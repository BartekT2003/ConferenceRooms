using Azure.Storage.Blobs;
using Azure.Storage.Blobs.Models;

namespace ConferenceRooms.Api.Services;

public interface IBlobStorageService
{
    Task<string> UploadRoomPhotoAsync(int roomId, IFormFile file);
    Task DeleteRoomPhotoAsync(string blobUrl);
    string GetCdnUrl(string blobUrl);
}

public class BlobStorageService : IBlobStorageService
{
    private readonly string? _connectionString;
    private readonly string _containerName;
    private readonly string _cdnEndpoint;

    public BlobStorageService(IConfiguration configuration)
    {
        _connectionString = configuration["AzureStorage:ConnectionString"];
        _containerName = configuration["AzureStorage:ContainerName"] ?? "room-photos";
        _cdnEndpoint = configuration["AzureStorage:CdnEndpoint"] ?? string.Empty;
    }

    public async Task<string> UploadRoomPhotoAsync(int roomId, IFormFile file)
    {
        if (string.IsNullOrEmpty(_connectionString))
            throw new InvalidOperationException("Azure Storage nie jest skonfigurowany. Ustaw AzureStorage:ConnectionString.");

        var containerClient = new BlobServiceClient(_connectionString)
            .GetBlobContainerClient(_containerName);
        try { await containerClient.CreateIfNotExistsAsync(PublicAccessType.Blob); } catch { /* container already exists */ }

        var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
        var blobName = $"rooms/{roomId}/{Guid.NewGuid()}{extension}";
        var blobClient = containerClient.GetBlobClient(blobName);

        var headers = new BlobHttpHeaders { ContentType = file.ContentType };
        using var stream = file.OpenReadStream();
        await blobClient.UploadAsync(stream, new BlobUploadOptions { HttpHeaders = headers });

        return blobClient.Uri.ToString();
    }

    public async Task DeleteRoomPhotoAsync(string blobUrl)
    {
        if (string.IsNullOrEmpty(_connectionString)) return;

        var uri = new Uri(blobUrl);
        var blobName = string.Join("/", uri.Segments.Skip(2));
        var containerClient = new BlobServiceClient(_connectionString)
            .GetBlobContainerClient(_containerName);
        await containerClient.GetBlobClient(blobName).DeleteIfExistsAsync();
    }

    public string GetCdnUrl(string blobUrl)
    {
        if (string.IsNullOrEmpty(_cdnEndpoint)) return blobUrl;
        var uri = new Uri(blobUrl);
        var path = string.Join("", uri.Segments.Skip(1));
        return $"{_cdnEndpoint.TrimEnd('/')}/{path}";
    }
}
