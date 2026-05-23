using ConferenceRooms.Api.Data;
using ConferenceRooms.Api.DTOs;
using ConferenceRooms.Api.Models;
using ConferenceRooms.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace ConferenceRooms.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class ReservationsController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly IQueueService _queueService;

    public ReservationsController(AppDbContext db, IQueueService queueService)
    {
        _db = db;
        _queueService = queueService;
    }

    private int CurrentUserId =>
        int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    private bool IsAdmin =>
        User.IsInRole("Admin");

    // GET /api/reservations?roomId=1&from=2026-01-01&to=2026-01-31
    [HttpGet]
    public async Task<ActionResult<IEnumerable<ReservationDto>>> GetAll(
        [FromQuery] int? roomId,
        [FromQuery] DateTime? from,
        [FromQuery] DateTime? to,
        [FromQuery] bool myOnly = false)
    {
        var query = _db.Reservations
            .Include(r => r.Room)
            .Include(r => r.User)
            .Where(r => r.Status == "Active");

        if (myOnly || !IsAdmin)
            query = query.Where(r => r.UserId == CurrentUserId);

        if (roomId.HasValue)
            query = query.Where(r => r.RoomId == roomId.Value);
        if (from.HasValue)
            query = query.Where(r => r.EndTime >= from.Value);
        if (to.HasValue)
            query = query.Where(r => r.StartTime <= to.Value);

        var reservations = await query.OrderBy(r => r.StartTime).ToListAsync();
        return Ok(reservations.Select(ToDto));
    }

    // GET /api/reservations/{id}
    [HttpGet("{id}")]
    public async Task<ActionResult<ReservationDto>> GetById(int id)
    {
        var r = await _db.Reservations
            .Include(r => r.Room)
            .Include(r => r.User)
            .FirstOrDefaultAsync(r => r.Id == id);

        if (r is null) return NotFound();
        if (!IsAdmin && r.UserId != CurrentUserId) return Forbid();

        return Ok(ToDto(r));
    }

    // POST /api/reservations
    [HttpPost]
    public async Task<ActionResult<ReservationDto>> Create(CreateReservationRequest request)
    {
        if (request.StartTime >= request.EndTime)
            return BadRequest(new { message = "Czas zakończenia musi być późniejszy niż czas rozpoczęcia." });

        if (request.StartTime < DateTime.UtcNow)
            return BadRequest(new { message = "Nie można tworzyć rezerwacji w przeszłości." });

        var room = await _db.Rooms.FindAsync(request.RoomId);
        if (room is null || !room.IsActive) return NotFound(new { message = "Sala nie istnieje lub jest nieaktywna." });

        if (request.AttendeesCount > room.Capacity)
            return BadRequest(new { message = $"Liczba uczestników ({request.AttendeesCount}) przekracza pojemność sali ({room.Capacity})." });

        var conflict = await _db.Reservations.AnyAsync(r =>
            r.RoomId == request.RoomId
            && r.Status == "Active"
            && r.StartTime < request.EndTime
            && r.EndTime > request.StartTime);

        if (conflict)
            return Conflict(new { message = "Sala jest już zarezerwowana w podanym terminie." });

        var reservation = new Reservation
        {
            RoomId = request.RoomId,
            UserId = CurrentUserId,
            Title = request.Title,
            Description = request.Description,
            StartTime = request.StartTime,
            EndTime = request.EndTime,
            AttendeesCount = request.AttendeesCount,
            Status = "Active"
        };

        _db.Reservations.Add(reservation);
        await _db.SaveChangesAsync();

        var created = await _db.Reservations
            .Include(r => r.Room)
            .Include(r => r.User)
            .FirstAsync(r => r.Id == reservation.Id);

        await _queueService.EnqueueEmailAsync(new EmailQueueMessage(
            "confirmation",
            created.User.Email,
            $"{created.User.FirstName} {created.User.LastName}",
            created.Room.Name, created.Room.Building, created.Room.Floor,
            created.Title, created.StartTime, created.EndTime, created.AttendeesCount));

        return CreatedAtAction(nameof(GetById), new { id = reservation.Id }, ToDto(created));
    }

    // PUT /api/reservations/{id}
    [HttpPut("{id}")]
    public async Task<ActionResult<ReservationDto>> Update(int id, UpdateReservationRequest request)
    {
        var reservation = await _db.Reservations
            .Include(r => r.Room)
            .Include(r => r.User)
            .FirstOrDefaultAsync(r => r.Id == id);

        if (reservation is null) return NotFound();
        if (!IsAdmin && reservation.UserId != CurrentUserId) return Forbid();
        if (reservation.Status == "Cancelled")
            return BadRequest(new { message = "Nie można edytować anulowanej rezerwacji." });

        if (request.StartTime >= request.EndTime)
            return BadRequest(new { message = "Czas zakończenia musi być późniejszy niż czas rozpoczęcia." });

        if (request.AttendeesCount > reservation.Room.Capacity)
            return BadRequest(new { message = $"Liczba uczestników przekracza pojemność sali ({reservation.Room.Capacity})." });

        var conflict = await _db.Reservations.AnyAsync(r =>
            r.RoomId == reservation.RoomId
            && r.Status == "Active"
            && r.Id != id
            && r.StartTime < request.EndTime
            && r.EndTime > request.StartTime);

        if (conflict)
            return Conflict(new { message = "Sala jest już zarezerwowana w podanym terminie." });

        reservation.Title = request.Title;
        reservation.Description = request.Description;
        reservation.StartTime = request.StartTime;
        reservation.EndTime = request.EndTime;
        reservation.AttendeesCount = request.AttendeesCount;

        await _db.SaveChangesAsync();
        return Ok(ToDto(reservation));
    }

    // DELETE /api/reservations/{id}
    [HttpDelete("{id}")]
    public async Task<IActionResult> Cancel(int id)
    {
        var reservation = await _db.Reservations
            .Include(r => r.Room)
            .Include(r => r.User)
            .FirstOrDefaultAsync(r => r.Id == id);

        if (reservation is null) return NotFound();
        if (!IsAdmin && reservation.UserId != CurrentUserId) return Forbid();
        if (reservation.Status == "Cancelled")
            return BadRequest(new { message = "Rezerwacja jest już anulowana." });

        reservation.Status = "Cancelled";
        await _db.SaveChangesAsync();

        await _queueService.EnqueueEmailAsync(new EmailQueueMessage(
            "cancellation",
            reservation.User.Email,
            $"{reservation.User.FirstName} {reservation.User.LastName}",
            reservation.Room.Name, reservation.Room.Building, reservation.Room.Floor,
            reservation.Title, reservation.StartTime, reservation.EndTime, reservation.AttendeesCount));

        return NoContent();
    }

    private static ReservationDto ToDto(Reservation r) => new(
        r.Id, r.RoomId, r.Room.Name, r.Room.Building, r.Room.Floor,
        r.UserId, $"{r.User.FirstName} {r.User.LastName}", r.User.Email,
        r.Title, r.Description, r.StartTime, r.EndTime,
        r.Status, r.AttendeesCount, r.CreatedAt);
}
