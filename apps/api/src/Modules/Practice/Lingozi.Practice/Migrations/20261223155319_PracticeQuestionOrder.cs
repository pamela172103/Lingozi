using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Lingozi.Practice.Migrations
{
    /// <inheritdoc />
    public partial class PracticeQuestionOrder : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "IsOrdered",
                schema: "practice",
                table: "PracticeSessions",
                type: "bit",
                nullable: false,
                defaultValue: false);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "IsOrdered",
                schema: "practice",
                table: "PracticeSessions");
        }
    }
}
