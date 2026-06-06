"""
Email utilities.
"""
from django.core.mail import EmailMessage
from django.template.loader import render_to_string
from django.utils import timezone
from core.models import Invoice, ActivityLog
from core.utils.pdf_utils import generate_invoice_pdf

def send_invoice_email(invoice_id, user):
    """
    Generates PDF and sends it to vendor via email.
    """
    invoice = Invoice.objects.select_related('vendor', 'purchase_order').get(id=invoice_id)
    
    # Generate PDF
    pdf_bytes = generate_invoice_pdf(invoice_id)
    
    # Render HTML email
    context = {'invoice': invoice}
    html_content = render_to_string('emails/invoice_email.html', context)
    
    subject = f"Invoice {invoice.invoice_number} from VendorBridge"
    
    email = EmailMessage(
        subject=subject,
        body=html_content,
        from_email='no-reply@vendorbridge.com',
        to=[invoice.vendor.contact_email],
    )
    email.content_subtype = "html"
    email.attach(f"{invoice.invoice_number}.pdf", pdf_bytes, 'application/pdf')
    
    email.send()
    
    # Update state
    if invoice.status == Invoice.Status.PENDING:
        invoice.status = Invoice.Status.SENT
    invoice.email_sent_at = timezone.now()
    invoice.save(update_fields=['status', 'email_sent_at'])
    
    ActivityLog.objects.create(
        user=user,
        entity_type=ActivityLog.EntityType.INVOICE,
        entity_id=invoice.id,
        action=ActivityLog.Action.EMAILED,
        description=f"Invoice {invoice.invoice_number} emailed to {invoice.vendor.company_name}",
    )
    
    return True
