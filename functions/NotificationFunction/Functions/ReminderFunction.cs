using Microsoft.Azure.Functions.Worker;
using Microsoft.Extensions.Logging;
using NotificationFunction.Data;
using Microsoft.EntityFrameworkCore;
using SendGrid;
using SendGrid.Helpers.Mail;

namespace NotificationFunction.Functions;

/// <summary>
/// Timer-triggered Azure Function – runs every hour.
/// Sends reminder emails for reservations starting in the next 24 hours.
/// </summary>
public class ReminderFunction
{
    private readonly FunctionDbContext _db;
    private readonly ILogger<ReminderFunction> _logger;

    public ReminderFunction(FunctionDbContext db, ILogger<ReminderFunction> logger)
    {
        _db = db;
        _logger = logger;
    }

    // Runs every hour: "0 0 * * * *"
    [Function("SendReservationReminders")]
    public async Task Run([TimerTrigger("0 0 * * * *")] TimerInfo timerInfo)
    {
        var now = DateTime.UtcNow;
        var in24h = now.AddHours(24);

        // Find active reservations starting in the next 24 hours that haven't had a reminder sent
        var reservations = await _db.Reservations
            .Include(r => r.Room)
            .Include(r => r.User)
            .Where(r =>
                r.Status == "Active" &&
                !r.ReminderSent &&
                r.StartTime >= now &&
                r.StartTime <= in24h)
            .ToListAsync();

        _logger.LogInformation("Found {Count} reservations to remind.", reservations.Count);

        var apiKey = Environment.GetEnvironmentVariable("SendGrid__ApiKey");
        if (string.IsNullOrEmpty(apiKey))
        {
            _logger.LogWarning("SendGridApiKey not configured. Skipping email sending.");
            return;
        }

        var client = new SendGridClient(apiKey);

        foreach (var reservation in reservations)
        {
            var subject = $"⏰ Przypomnienie: {reservation.Title} – jutro o {reservation.StartTime:HH:mm}";
            var body = $@"
<h2>Przypomnienie o rezerwacji</h2>
<p>Cześć {reservation.User.FirstName}!</p>
<p>Przypominamy o Twojej zaplanowanej rezerwacji:</p>
<table style='border-collapse:collapse;margin:16px 0'>
  <tr><td style='padding:4px 12px 4px 0;color:#666'>Tytuł:</td><td><strong>{reservation.Title}</strong></td></tr>
  <tr><td style='padding:4px 12px 4px 0;color:#666'>Sala:</td><td>{reservation.Room.Name} (Budynek {reservation.Room.Building}, piętro {reservation.Room.Floor})</td></tr>
  <tr><td style='padding:4px 12px 4px 0;color:#666'>Termin:</td><td>{reservation.StartTime:dd.MM.yyyy HH:mm} – {reservation.EndTime:HH:mm}</td></tr>
</table>
<p style='color:#888;font-size:13px'>System Rezerwacji Sal Konferencyjnych – RoomBook</p>
";
            var fromEmail = Environment.GetEnvironmentVariable("SendGrid__FromEmail") ?? "talbart2003@gmail.com";
            var fromName = Environment.GetEnvironmentVariable("SendGrid__FromName") ?? "Conference Rooms";
            var msg = MailHelper.CreateSingleEmail(
                from: new EmailAddress(fromEmail, fromName),
                to: new EmailAddress(reservation.User.Email, $"{reservation.User.FirstName} {reservation.User.LastName}"),
                subject: subject,
                plainTextContent: $"Przypomnienie: {reservation.Title} – {reservation.StartTime:dd.MM.yyyy HH:mm}, sala {reservation.Room.Name}",
                htmlContent: body
            );

            var response = await client.SendEmailAsync(msg);

            if (response.IsSuccessStatusCode)
            {
                reservation.ReminderSent = true;
                _logger.LogInformation("Reminder sent to {Email} for reservation #{Id}", reservation.User.Email, reservation.Id);
            }
            else
            {
                _logger.LogError("Failed to send reminder to {Email}: {Status}", reservation.User.Email, response.StatusCode);
            }
        }

        await _db.SaveChangesAsync();
    }
}
