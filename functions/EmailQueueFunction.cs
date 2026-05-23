using Microsoft.Azure.Functions.Worker;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using SendGrid;
using SendGrid.Helpers.Mail;
using System.Text.Json;

namespace ConferenceRooms.Functions;

public record EmailQueueMessage(
    string Type,
    string ToEmail,
    string ToName,
    string RoomName,
    string Building,
    string Floor,
    string Title,
    DateTime StartTime,
    DateTime EndTime,
    int AttendeesCount
);

public class EmailQueueFunction
{
    private readonly ILogger<EmailQueueFunction> _logger;
    private readonly string _apiKey;
    private readonly string _fromEmail;
    private readonly string _fromName;

    public EmailQueueFunction(ILogger<EmailQueueFunction> logger, IConfiguration configuration)
    {
        _logger = logger;
        _apiKey = configuration["SendGrid:ApiKey"] ?? string.Empty;
        _fromEmail = configuration["SendGrid:FromEmail"] ?? "talbart2003@gmail.com";
        _fromName = configuration["SendGrid:FromName"] ?? "Conference Rooms";
    }

    [Function("ProcessEmailQueue")]
    public async Task Run(
        [QueueTrigger("email-notifications", Connection = "AzureWebJobsStorage")] string messageText)
    {
        var message = JsonSerializer.Deserialize<EmailQueueMessage>(messageText,
            new JsonSerializerOptions { PropertyNameCaseInsensitive = true });

        if (message is null)
        {
            _logger.LogError("Nie można zdekodować wiadomości z kolejki.");
            return;
        }

        _logger.LogInformation("Wysyłanie e-maila [{Type}] do {Email}", message.Type, message.ToEmail);

        if (string.IsNullOrEmpty(_apiKey))
        {
            _logger.LogWarning("SendGrid:ApiKey nie jest skonfigurowany.");
            return;
        }

        var subject = message.Type == "confirmation"
            ? "Potwierdzenie rezerwacji sali"
            : "Anulowanie rezerwacji sali";

        var html = message.Type == "confirmation"
            ? BuildConfirmationHtml(message)
            : BuildCancellationHtml(message);

        var client = new SendGridClient(_apiKey);
        var msg = MailHelper.CreateSingleEmail(
            new EmailAddress(_fromEmail, _fromName),
            new EmailAddress(message.ToEmail, message.ToName),
            subject, plainTextContent: null, htmlContent: html);

        var response = await client.SendEmailAsync(msg);

        if (response.IsSuccessStatusCode)
            _logger.LogInformation("E-mail wysłany do {Email}", message.ToEmail);
        else
            _logger.LogError("Błąd SendGrid: {Status}", response.StatusCode);
    }

    private static string BuildConfirmationHtml(EmailQueueMessage d) => $"""
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto">
          <h2 style="color:#2563eb">Rezerwacja potwierdzona ✓</h2>
          <p>Cześć <strong>{d.ToName}</strong>,</p>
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

    private static string BuildCancellationHtml(EmailQueueMessage d) => $"""
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto">
          <h2 style="color:#dc2626">Rezerwacja anulowana</h2>
          <p>Cześć <strong>{d.ToName}</strong>,</p>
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
