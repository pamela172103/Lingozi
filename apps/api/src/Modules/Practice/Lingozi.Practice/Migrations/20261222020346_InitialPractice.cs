using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Lingozi.Practice.Migrations
{
    /// <inheritdoc />
    public partial class InitialPractice : Migration
    {
        private static readonly string[] SessionUserKey = ["Id", "UserId"];
        private static readonly string[] AttemptSessionPosition = ["SessionId", "Position"];
        private static readonly string[] AttemptSessionUser = ["SessionId", "UserId"];
        private static readonly string[] SessionUserStartedAt = ["UserId", "StartedAt"];
        private static readonly bool[] SessionUserStartedAtDescending = [false, true];

        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.EnsureSchema(
                name: "practice");

            migrationBuilder.CreateTable(
                name: "PracticeSessions",
                schema: "practice",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    UserId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Mode = table.Column<byte>(type: "tinyint", nullable: false),
                    SourceType = table.Column<byte>(type: "tinyint", nullable: false),
                    SourceId = table.Column<Guid>(type: "uniqueidentifier", nullable: true),
                    Status = table.Column<byte>(type: "tinyint", nullable: false),
                    ItemCount = table.Column<short>(type: "smallint", nullable: false),
                    CorrectCount = table.Column<short>(type: "smallint", nullable: false),
                    StartedAt = table.Column<DateTime>(type: "datetime2(3)", nullable: false),
                    CompletedAt = table.Column<DateTime>(type: "datetime2(3)", nullable: true),
                    RowVersion = table.Column<byte[]>(type: "rowversion", rowVersion: true, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_PracticeSessions", x => x.Id);
                    table.UniqueConstraint("AK_PracticeSessions_Id_UserId", x => new { x.Id, x.UserId });
                    table.CheckConstraint("CK_PracticeSessions_Counts", "[ItemCount] BETWEEN 1 AND 50 AND [CorrectCount] BETWEEN 0 AND [ItemCount]");
                    table.CheckConstraint("CK_PracticeSessions_Mode", "[Mode] IN (1, 2)");
                    table.CheckConstraint("CK_PracticeSessions_Source", "([SourceType] = 1 AND [SourceId] IS NULL) OR ([SourceType] IN (2, 3) AND [SourceId] IS NOT NULL)");
                    table.CheckConstraint("CK_PracticeSessions_Status", "[Status] IN (0, 1, 2)");
                });

            // Accounts owns its own DbContext and migrates before Practice.
            migrationBuilder.AddForeignKey(
                name: "FK_PracticeSessions_Users_UserId",
                schema: "practice",
                table: "PracticeSessions",
                column: "UserId",
                principalSchema: "accounts",
                principalTable: "Users",
                principalColumn: "Id");

            migrationBuilder.CreateTable(
                name: "PracticeAttempts",
                schema: "practice",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    SessionId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    UserId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    ItemId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Position = table.Column<short>(type: "smallint", nullable: false),
                    PromptSnapshot = table.Column<string>(type: "nvarchar(2000)", maxLength: 2000, nullable: false),
                    ExpectedAnswerSnapshot = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: false),
                    PartOfSpeech = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: true),
                    Example = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                    SubmittedAnswer = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                    IsCorrect = table.Column<bool>(type: "bit", nullable: true),
                    AnsweredAt = table.Column<DateTime>(type: "datetime2(3)", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_PracticeAttempts", x => x.Id);
                    table.ForeignKey(
                        name: "FK_PracticeAttempts_PracticeSessions_SessionId_UserId",
                        columns: x => new { x.SessionId, x.UserId },
                        principalSchema: "practice",
                        principalTable: "PracticeSessions",
                        principalColumns: SessionUserKey,
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_PracticeAttempts_SessionId_Position",
                schema: "practice",
                table: "PracticeAttempts",
                columns: AttemptSessionPosition,
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_PracticeAttempts_SessionId_UserId",
                schema: "practice",
                table: "PracticeAttempts",
                columns: AttemptSessionUser);

            migrationBuilder.CreateIndex(
                name: "IX_PracticeSessions_UserId_StartedAt",
                schema: "practice",
                table: "PracticeSessions",
                columns: SessionUserStartedAt,
                descending: SessionUserStartedAtDescending);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "PracticeAttempts",
                schema: "practice");

            migrationBuilder.DropTable(
                name: "PracticeSessions",
                schema: "practice");
        }
    }
}
