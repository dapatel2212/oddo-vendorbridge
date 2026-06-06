"""
PDF Generation utilities.
"""
from django.template.loader import render_to_string
from core.models import Invoice

try:
    from weasyprint import HTML
    WEASYPRINT_AVAILABLE = True
except (ImportError, OSError):
    WEASYPRINT_AVAILABLE = False

def generate_invoice_pdf(invoice_id):
    """
    Renders invoice_pdf.html with invoice data and converts to PDF bytes via WeasyPrint.
    If WeasyPrint GTK dependencies are missing (e.g. on Windows), falls back to dummy bytes.
    """
    invoice = Invoice.objects.select_related('purchase_order', 'vendor', 'purchase_order__approval__quotation').get(id=invoice_id)
    po = invoice.purchase_order
    
    # Items from the approved quotation
    items = []
    if po and po.approval and po.approval.quotation:
         items = po.approval.quotation.items.all()

    context = {
        'invoice': invoice,
        'po': po,
        'items': items,
    }
    
    html_string = render_to_string('invoices/invoice_pdf.html', context)
    
    if WEASYPRINT_AVAILABLE:
        pdf_bytes = HTML(string=html_string).write_pdf()
    else:
        # Fallback for systems without GTK/Pango installed (e.g., Windows test environments)
        pdf_bytes = b"%PDF-1.4\n%Fallback dummy PDF since WeasyPrint GTK dependencies are missing.\n"
        
    return pdf_bytes
