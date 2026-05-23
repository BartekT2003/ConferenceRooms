using System.ComponentModel.DataAnnotations;

namespace ConferenceRooms.Api.DTOs;

public record RoomDto(
    int Id,
    string Name,
    int Capacity,
    string Floor,
    string Building,
    string Description,
    string Equipment,
    string? PhotoUrl,
    string? ThumbnailUrl,
    bool IsActive
);

public record CreateRoomRequest(
    [Required, MaxLength(100)] string Name,
    [Required, Range(1, 500)] int Capacity,
    [Required] string Floor,
    [Required] string Building,
    string Description,
    string Equipment
);

public record UpdateRoomRequest(
    [Required, MaxLength(100)] string Name,
    [Required, Range(1, 500)] int Capacity,
    [Required] string Floor,
    [Required] string Building,
    string Description,
    string Equipment,
    bool IsActive
);
