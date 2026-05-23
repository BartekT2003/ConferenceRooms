using Azure.Storage.Queues;
using System.Text.Json;

namespace ConferenceRooms.Api.Services;

public record EmailQueueMessage(
    string Type,        // "confirmation" | "cancellation"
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

public interface IQueueService
{
    Task EnqueueEmailAsync(EmailQueueMessage message);
}

public class QueueService : IQueueService
{
    private readonly string? _connectionString;
    private const string QueueName = "email-notifications";
    private readonly ILogger<QueueService> _logger;

    public QueueService(IConfiguration configuration, ILogger<QueueService> logger)
    {
        _connectionString = configuration["AzureStorage:ConnectionString"];
        _logger = logger;
    }

    public async Task EnqueueEmailAsync(EmailQueueMessage message)
    {
        if (string.IsNullOrEmpty(_connectionString))
        {
            _logger.LogWarning("Azure Storage nie jest skonfigurowany — wiadomość email pominięta.");
            return;
        }

        try
        {
            var client = new QueueClient(_connectionString, QueueName);
            await client.CreateIfNotExistsAsync();
            await client.SendMessageAsync(BinaryData.FromObjectAsJson(message));
            _logger.LogInformation("Wiadomość email [{Type}] dodana do kolejki dla {Email}", message.Type, message.ToEmail);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Błąd podczas dodawania wiadomości do kolejki Azure Storage");
        }
    }
}
