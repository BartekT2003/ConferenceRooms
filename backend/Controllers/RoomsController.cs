using ConferenceRooms.Api.Data;
using ConferenceRooms.Api.DTOs;
using ConferenceRooms.Api.Models;
using ConferenceRooms.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Distributed;
using System.Text.Json;

namespace ConferenceRooms.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class RoomsController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly IBlobStorageService _blobService;
    private readonly IDistributedCache _cache;

    private static readonly DistributedCacheEntryOptions CacheOptions = new()
    {
        AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(5)
    };

    public RoomsController(AppDbContext db, IBlobStorageService blobService, IDistributedCache cache)
    {
        _db = db;
        _blobService = blobService;
        _cache = cache;
    }

    // GET /api/rooms?floor=1&minCapacity=5
    [HttpGet]
    public async Task<ActionResult<IEnumerable<RoomDto>>> GetAll(
        [FromQuery] string? floor,
        [FromQuery] int? minCapacity,
        [FromQuery] string? building)
    {
        List<RoomDto> rooms;
        try
        {
            var cachedJson = await _cache.GetStringAsync("rooms:all");
            if (cachedJson is not null)
            {
                rooms = JsonSerializer.Deserialize<List<RoomDto>>(cachedJson)!;
            }
            else
            {
                var dbRooms = await _db.Rooms.Where(r => r.IsActive).OrderBy(r => r.Name).ToListAsync();
                rooms = dbRooms.Select(ToDto).ToList();
                try { await _cache.SetStringAsync("rooms:all", JsonSerializer.Serialize(rooms), CacheOptions); } catch { /* cache unavailable */ }
            }
        }
        catch
        {
            var dbRooms = await _db.Rooms.Where(r => r.IsActive).OrderBy(r => r.Name).ToListAsync();
            rooms = dbRooms.Select(ToDto).ToList();
        }

        IEnumerable<RoomDto> result = rooms;
        if (!string.IsNullOrEmpty(floor)) result = result.Where(r => r.Floor == floor);
        if (minCapacity.HasValue) result = result.Where(r => r.Capacity >= minCapacity.Value);
        if (!string.IsNullOrEmpty(building)) result = result.Where(r => r.Building == building);

        return Ok(result);
    }

    // GET /api/rooms/{id}
    [HttpGet("{id}")]
    public async Task<ActionResult<RoomDto>> GetById(int id)
    {
        var cacheKey = $"room:{id}";
        try
        {
            var cachedJson = await _cache.GetStringAsync(cacheKey);
            if (cachedJson is not null)
                return Ok(JsonSerializer.Deserialize<RoomDto>(cachedJson)!);
        }
        catch { /* cache unavailable, fall through to DB */ }

        var room = await _db.Rooms.FindAsync(id);
        if (room is null) return NotFound();

        var dto = ToDto(room);
        try { await _cache.SetStringAsync(cacheKey, JsonSerializer.Serialize(dto), CacheOptions); } catch { /* cache unavailable */ }
        return Ok(dto);
    }

    // GET /api/rooms/{id}/availability?startTime=...&endTime=...
    [HttpGet("{id}/availability")]
    public async Task<ActionResult<object>> CheckAvailability(int id, [FromQuery] AvailabilityRequest request)
    {
        if (request.StartTime >= request.EndTime)
            return BadRequest(new { message = "Czas zakończenia musi być późniejszy niż czas rozpoczęcia." });

        var room = await _db.Rooms.FindAsync(id);
        if (room is null) return NotFound();

        var conflict = await _db.Reservations
            .Where(r => r.RoomId == id
                     && r.Status == "Active"
                     && r.Id != (request.ExcludeReservationId ?? 0)
                     && r.StartTime < request.EndTime
                     && r.EndTime > request.StartTime)
            .Select(r => new { r.StartTime, r.EndTime, r.Title })
            .FirstOrDefaultAsync();

        return Ok(new { isAvailable = conflict is null, conflict });
    }

    // POST /api/rooms (Admin only)
    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<RoomDto>> Create(CreateRoomRequest request)
    {
        var room = new Room
        {
            Name = request.Name,
            Capacity = request.Capacity,
            Floor = request.Floor,
            Building = request.Building,
            Description = request.Description,
            Equipment = request.Equipment
        };

        _db.Rooms.Add(room);
        await _db.SaveChangesAsync();
        await _cache.RemoveAsync("rooms:all");

        return CreatedAtAction(nameof(GetById), new { id = room.Id }, ToDto(room));
    }

    // PUT /api/rooms/{id} (Admin only)
    [HttpPut("{id}")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<RoomDto>> Update(int id, UpdateRoomRequest request)
    {
        var room = await _db.Rooms.FindAsync(id);
        if (room is null) return NotFound();

        room.Name = request.Name;
        room.Capacity = request.Capacity;
        room.Floor = request.Floor;
        room.Building = request.Building;
        room.Description = request.Description;
        room.Equipment = request.Equipment;
        room.IsActive = request.IsActive;

        await _db.SaveChangesAsync();
        await Task.WhenAll(
            _cache.RemoveAsync("rooms:all"),
            _cache.RemoveAsync($"room:{id}"));

        return Ok(ToDto(room));
    }

    // POST /api/rooms/{id}/photo (Admin only)
    [HttpPost("{id}/photo")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<RoomDto>> UploadPhoto(int id, IFormFile file)
    {
        var room = await _db.Rooms.FindAsync(id);
        if (room is null) return NotFound();

        var allowed = new[] { ".jpg", ".jpeg", ".png", ".webp" };
        var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (!allowed.Contains(ext))
            return BadRequest(new { message = "Dozwolone formaty: JPG, PNG, WebP." });

        if (room.PhotoUrl is not null)
            await _blobService.DeleteRoomPhotoAsync(room.PhotoUrl);

        var blobUrl = await _blobService.UploadRoomPhotoAsync(id, file);
        room.PhotoUrl = blobUrl;
        room.ThumbnailUrl = _blobService.GetCdnUrl(blobUrl);

        await _db.SaveChangesAsync();
        await Task.WhenAll(
            _cache.RemoveAsync("rooms:all"),
            _cache.RemoveAsync($"room:{id}"));

        return Ok(ToDto(room));
    }

    // DELETE /api/rooms/{id} (Admin only)
    [HttpDelete("{id}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Delete(int id)
    {
        var room = await _db.Rooms.FindAsync(id);
        if (room is null) return NotFound();

        var hasReservations = await _db.Reservations
            .AnyAsync(r => r.RoomId == id && r.Status == "Active" && r.EndTime > DateTime.UtcNow);

        if (hasReservations)
            return Conflict(new { message = "Nie można usunąć sali z aktywnymi rezerwacjami." });

        room.IsActive = false;
        await _db.SaveChangesAsync();
        await Task.WhenAll(
            _cache.RemoveAsync("rooms:all"),
            _cache.RemoveAsync($"room:{id}"));

        return NoContent();
    }

    private RoomDto ToDto(Room r) => new(
        r.Id, r.Name, r.Capacity, r.Floor, r.Building, r.Description,
        r.Equipment, r.PhotoUrl, r.ThumbnailUrl, r.IsActive);
}
