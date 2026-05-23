using SendGrid;
using SendGrid.Helpers.Mail;

namespace ConferenceRooms.Api.Services;

public interface IEmailService
{
    Task SendReservationConfirmationAsync(string toEmail, string toName, ReservationEmailData data);
    Task SendReservationCancellationAsync(string toEmail, string toName, ReservationEmailData data);
}

public record ReservationEmailData(
    string RoomName,
    string Building,
    string Floor,
    string Title,
    DateTime StartTime,
    DateTime EndTime,
    int AttendeesCount
);

public class EmailService : IEmailService
{
    private readonly string? _apiKey;
    private readonly string _fromEmail;
    private readonly string _fromName;
    private readonly ILogger<EmailService> _logger;

    public EmailService(IConfiguration configuration, ILogger<EmailService> logger)
    {
        _apiKey = configuration["SendGrid:ApiKey"];
        _fromEmail = configuration["SendGrid:FromEmail"] ?? "noreply@conferencerooms.pl";
        _fromName = configuration["SendGrid:FromName"] ?? "Conference Rooms";
        _logger = logger;
    }

    public Task SendReservationConfirmationAsync(string toEmail, string toName, ReservationEmailData data) =>
        SendAsync(toEmail, toName, "Potwierdzenie rezerwacji sali", BuildConfirmationHtml(toName, data));

    public Task SendReservationCancellationAsync(string toEmail, string toName, ReservationEmailData data) =>
        SendAsync(toEmail, toName, "Anulowanie rezerwacji sali", BuildCancellationHtml(toName, data));

    private async Task SendAsync(string toEmail, string toName, string subject, string html)
    {
        if (string.IsNullOrEmpty(_apiKey))
        {
            _logger.LogWarning("SendGrid:ApiKey nie jest skonfigurowany — e-mail do {Email} pominięty.", toEmail);
            return;
        }

        var client = new SendGridClient(_apiKey);
        var msg = MailHelper.CreateSingleEmail(
            new EmailAddress(_fromEmail, _fromName),
            new EmailAddress(toEmail, toName),
            subject,
            plainTextContent: null,
            htmlContent: html);

        var response = await client.SendEmailAsync(msg);

        if (!response.IsSuccessStatusCode)
            _logger.LogError("Błąd wysyłania e-maila do {Email}: {Status}", toEmail, response.StatusCode);
    }

    private static string BuildConfirmationHtml(string name, ReservationEmailData d) => $"""
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto">
          <h2 style="color:#2563eb">Rezerwacja potwierdzona ✓</h2>
          <p>Cześć <strong>{name}</strong>,</p>
          <p>Twoja rezerwacja została pomyślnie utworzona.</p>
          <table style="border-collapse:collapse;width:100%;margin:16px 0">
            <tr style="background:#f3f4f6">
              <td style="padding:10px;font-weight:bold">Sala</td>
              <td style="padding:10px">{d.RoomName} ({d.Building}, piętro {d.Floor})</td>
            </tr>
            <tr>
              <td style="padding:10px;font-weight:bold">Temat</td>
              <td style="padding:10px">{d.Title}</td>
            </tr>
            <tr style="background:#f3f4f6">
              <td style="padding:10px;font-weight:bold">Początek</td>
              <td style="padding:10px">{d.StartTime:dd.MM.yyyy HH:mm}</td>
            </tr>
            <tr>
              <td style="padding:10px;font-weight:bold">Koniec</td>
              <td style="padding:10px">{d.EndTime:dd.MM.yyyy HH:mm}</td>
            </tr>
            <tr style="background:#f3f4f6">
              <td style="padding:10px;font-weight:bold">Liczba uczestników</td>
              <td style="padding:10px">{d.AttendeesCount}</td>
            </tr>
          </table>
          <p style="color:#6b7280;font-size:13px">W razie pytań skontaktuj się z administratorem systemu.</p>
        </div>
        """;

    private static string BuildCancellationHtml(string name, ReservationEmailData d) => $"""
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto">
          <h2 style="color:#dc2626">Rezerwacja anulowana</h2>
          <p>Cześć <strong>{name}</strong>,</p>
          <p>Poniższa rezerwacja została anulowana.</p>
          <table style="border-collapse:collapse;width:100%;margin:16px 0">
            <tr style="background:#f3f4f6">
              <td style="padding:10px;font-weight:bold">Sala</td>
              <td style="padding:10px">{d.RoomName} ({d.Building}, piętro {d.Floor})</td>
            </tr>
            <tr>
              <td style="padding:10px;font-weight:bold">Temat</td>
              <td style="padding:10px">{d.Title}</td>
            </tr>
            <tr style="background:#f3f4f6">
              <td style="padding:10px;font-weight:bold">Planowany początek</td>
              <td style="padding:10px">{d.StartTime:dd.MM.yyyy HH:mm}</td>
            </tr>
            <tr>
              <td style="padding:10px;font-weight:bold">Planowany koniec</td>
              <td style="padding:10px">{d.EndTime:dd.MM.yyyy HH:mm}</td>
            </tr>
          </table>
          <p style="color:#6b7280;font-size:13px">Jeśli to pomyłka, zaloguj się i złóż nową rezerwację.</p>
        </div>
        """;
}
