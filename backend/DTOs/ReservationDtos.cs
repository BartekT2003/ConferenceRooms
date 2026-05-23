using System.ComponentModel.DataAnnotations;

namespace ConferenceRooms.Api.DTOs;

public record ReservationDto(
    int Id,
    int RoomId,
    string RoomName,
    string RoomBuilding,
    string RoomFloor,
    int UserId,
    string UserFullName,
    string UserEmail,
    string Title,
    string? Description,
    DateTime StartTime,
    DateTime EndTime,
    string Status,
    int AttendeesCount,
    DateTime CreatedAt
);

public record CreateReservationRequest(
    [Required] int RoomId,
    [Required, MaxLength(200)] string Title,
    string? Description,
    [Required] DateTime StartTime,
    [Required] DateTime EndTime,
    [Range(1, 500)] int AttendeesCount
);

public record UpdateReservationRequest(
    [Required, MaxLength(200)] string Title,
    string? Description,
    [Required] DateTime StartTime,
    [Required] DateTime EndTime,
    [Range(1, 500)] int AttendeesCount
);

public record AvailabilityRequest(
    [Required] DateTime StartTime,
    [Required] DateTime EndTime,
    int? ExcludeReservationId
);
