using ConferenceRooms.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace ConferenceRooms.Api.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<User> Users => Set<User>();
    public DbSet<Room> Rooms => Set<Room>();
    public DbSet<Reservation> Reservations => Set<Reservation>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<User>(e =>
        {
            e.HasIndex(u => u.Email).IsUnique();
            e.Property(u => u.Role).HasDefaultValue("User");
        });

        modelBuilder.Entity<Room>(e =>
        {
            e.Property(r => r.IsActive).HasDefaultValue(true);
        });

        modelBuilder.Entity<Reservation>(e =>
        {
            e.HasOne(r => r.Room)
             .WithMany(room => room.Reservations)
             .HasForeignKey(r => r.RoomId)
             .OnDelete(DeleteBehavior.Restrict);

            e.HasOne(r => r.User)
             .WithMany(u => u.Reservations)
             .HasForeignKey(r => r.UserId)
             .OnDelete(DeleteBehavior.Restrict);

            e.HasIndex(r => new { r.RoomId, r.StartTime, r.EndTime });
        });

        // Seed rooms only (no BCrypt here – admin is seeded in Program.cs)
        modelBuilder.Entity<Room>().HasData(
            new Room { Id = 1, Name = "Sala Burza Mózgów", Capacity = 8, Floor = "1", Building = "A", Description = "Sala kreatywna z tablicami suchościeralnymi", Equipment = "[\"whiteboard\",\"TV\",\"flipchart\"]", IsActive = true, CreatedAt = new DateTime(2026, 1, 1, 0, 0, 0, DateTimeKind.Utc) },
            new Room { Id = 2, Name = "Sala Konferencyjna A", Capacity = 20, Floor = "2", Building = "A", Description = "Duża sala z projektorem i nagłośnieniem", Equipment = "[\"projector\",\"microphone\",\"whiteboard\",\"TV\"]", IsActive = true, CreatedAt = new DateTime(2026, 1, 1, 0, 0, 0, DateTimeKind.Utc) },
            new Room { Id = 3, Name = "Pokój Spotkań B", Capacity = 4, Floor = "1", Building = "B", Description = "Kameralna sala na małe spotkania", Equipment = "[\"TV\",\"whiteboard\"]", IsActive = true, CreatedAt = new DateTime(2026, 1, 1, 0, 0, 0, DateTimeKind.Utc) }
        );
    }
}
