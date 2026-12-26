using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Lingozi.Accounts.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddUserBlockedAt : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTime>(
                name: "BlockedAt",
                schema: "accounts",
                table: "Users",
                type: "datetime2(3)",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "BlockedAt",
                schema: "accounts",
                table: "Users");
        }
    }
}
