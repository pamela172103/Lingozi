using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace Lingozi.Practice;

public sealed class PracticeDbContext(DbContextOptions<PracticeDbContext> options) : DbContext(options)
{
    public const string Schema = "practice";

    internal DbSet<PracticeSession> Sessions => Set<PracticeSession>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        ArgumentNullException.ThrowIfNull(modelBuilder);
        modelBuilder.HasDefaultSchema(Schema);
        modelBuilder.Entity<PracticeSession>(entity =>
        {
            entity.ToTable("PracticeSessions", table =>
            {
                table.HasCheckConstraint("CK_PracticeSessions_Mode", "[Mode] IN (1, 2)");
                table.HasCheckConstraint("CK_PracticeSessions_Source", "([SourceType] = 1 AND [SourceId] IS NULL) OR ([SourceType] IN (2, 3) AND [SourceId] IS NOT NULL)");
                table.HasCheckConstraint("CK_PracticeSessions_Status", "[Status] IN (0, 1, 2)");
                table.HasCheckConstraint("CK_PracticeSessions_Counts", "[ItemCount] BETWEEN 1 AND 50 AND [CorrectCount] BETWEEN 0 AND [ItemCount]");
            });
            entity.HasKey(s => s.Id);
            entity.HasAlternateKey(s => new { s.Id, s.UserId });
            entity.HasIndex(s => new { s.UserId, s.StartedAt }).IsDescending(false, true);
            entity.Property(s => s.StartedAt).HasColumnType("datetime2(3)");
            entity.Property(s => s.CompletedAt).HasColumnType("datetime2(3)");
            entity.Property(s => s.IsOrdered).HasDefaultValue(false);
            entity.Property(s => s.RowVersion).IsRowVersion();
            entity.HasMany(s => s.Attempts).WithOne()
                .HasForeignKey(a => new { a.SessionId, a.UserId })
                .HasPrincipalKey(s => new { s.Id, s.UserId })
                .OnDelete(DeleteBehavior.Cascade);
        });
        modelBuilder.Entity<PracticeAttempt>(entity =>
        {
            entity.ToTable("PracticeAttempts");
            entity.HasKey(a => a.Id);
            entity.HasIndex(a => new { a.SessionId, a.Position }).IsUnique();
            entity.Property(a => a.PromptSnapshot).HasMaxLength(2000);
            entity.Property(a => a.ExpectedAnswerSnapshot).HasMaxLength(1000);
            entity.Property(a => a.SubmittedAnswer).HasMaxLength(1000);
            entity.Property(a => a.PartOfSpeech).HasMaxLength(30);
            entity.Property(a => a.Example).HasMaxLength(1000);
            entity.Property(a => a.AnsweredAt).HasColumnType("datetime2(3)").IsConcurrencyToken();
        });
    }
}

internal sealed class PracticeDbContextDesignTimeFactory : IDesignTimeDbContextFactory<PracticeDbContext>
{
    public PracticeDbContext CreateDbContext(string[] args) =>
        new(new DbContextOptionsBuilder<PracticeDbContext>()
            .UseSqlServer("Server=design-time;Database=Lingozi", sql => sql.MigrationsHistoryTable("__EFMigrationsHistory", PracticeDbContext.Schema))
            .Options);
}

internal sealed class PracticeSession
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public byte Mode { get; set; } = 1;
    public byte SourceType { get; set; } = 1;
    public Guid? SourceId { get; set; }
    public bool IsOrdered { get; set; }
    public byte Status { get; set; }
    public short ItemCount { get; set; }
    public short CorrectCount { get; set; }
    public DateTime StartedAt { get; set; }
    public DateTime? CompletedAt { get; set; }
    public byte[] RowVersion { get; set; } = [];
    public List<PracticeAttempt> Attempts { get; set; } = [];
}

internal sealed class PracticeAttempt
{
    public Guid Id { get; set; }
    public Guid SessionId { get; set; }
    public Guid UserId { get; set; }
    public Guid ItemId { get; set; }
    public short Position { get; set; }
    public string PromptSnapshot { get; set; } = string.Empty;
    public string ExpectedAnswerSnapshot { get; set; } = string.Empty;
    public string? PartOfSpeech { get; set; }
    public string? Example { get; set; }
    public string? SubmittedAnswer { get; set; }
    public bool? IsCorrect { get; set; }
    public DateTime? AnsweredAt { get; set; }
}
