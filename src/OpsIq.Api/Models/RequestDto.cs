namespace OpsIq.Models;

using System.ComponentModel.DataAnnotations;
public class RequestDto
{
    [Required]
    public string Question { get; set; } = string.Empty;
    public string? SessionId { get; set; } = string.Empty;
    public Guid? ConversationId { get; set; }
}