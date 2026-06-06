"""
Seed demo data for VendorBridge.
"""
import sys
from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone
from core.models import (
    User, Vendor, RFQ, RFQItem, Quotation, QuotationItem,
    Approval, PurchaseOrder, Invoice, ActivityLog
)
from decimal import Decimal

class Command(BaseCommand):
    help = 'Seeds demo data for VendorBridge ERP'

    def add_arguments(self, parser):
        parser.add_argument(
            '--clear',
            action='store_true',
            help='Clear all existing data before seeding',
        )

    def handle(self, *args, **options):
        if options['clear']:
            self.stdout.write('Clearing existing data...')
            User.objects.all().delete()
            # Cascade deletes the rest
            self.stdout.write(self.style.SUCCESS('Data cleared.'))

        with transaction.atomic():
            self.stdout.write('Seeding data...')
            
            # Users
            admin = User.objects.create_superuser(
                username='admin@vendorbridge.com',
                email='admin@vendorbridge.com',
                password='Admin123!',
                first_name='Admin',
                last_name='User',
                role=User.Role.ADMIN
            )
            officer = User.objects.create_user(
                username='officer@vendorbridge.com',
                email='officer@vendorbridge.com',
                password='Officer123!',
                first_name='John',
                last_name='Officer',
                role=User.Role.OFFICER
            )
            approver = User.objects.create_user(
                username='approver@vendorbridge.com',
                email='approver@vendorbridge.com',
                password='Approver123!',
                first_name='Sarah',
                last_name='Manager',
                role=User.Role.APPROVER
            )
            v1_user = User.objects.create_user(
                username='raj@infra.com',
                email='raj@infra.com',
                password='Vendor123!',
                first_name='Raj',
                last_name='Patel',
                role=User.Role.VENDOR
            )
            v2_user = User.objects.create_user(
                username='anil@techsupplies.com',
                email='anil@techsupplies.com',
                password='Vendor123!',
                first_name='Anil',
                last_name='Sharma',
                role=User.Role.VENDOR
            )
            v3_user = User.objects.create_user(
                username='priya@officepro.com',
                email='priya@officepro.com',
                password='Vendor123!',
                first_name='Priya',
                last_name='Desai',
                role=User.Role.VENDOR
            )
            v4_user = User.objects.create_user(
                username='neha@globalmaterials.com',
                email='neha@globalmaterials.com',
                password='Vendor123!',
                first_name='Neha',
                last_name='Gupta',
                role=User.Role.VENDOR
            )
            
            # Vendors
            v1 = Vendor.objects.create(
                user=v1_user, company_name='Infra Supplies Pvt Ltd', gst_number='22AAAAA0000A1Z5',
                category=Vendor.Category.FURNITURE, contact_email=v1_user.email,
                status=Vendor.Status.ACTIVE, created_by=admin
            )
            v2 = Vendor.objects.create(
                user=v2_user, company_name='TechSupplies Ltd', gst_number='22BBBBB0000B1Z5',
                category=Vendor.Category.IT_HARDWARE, contact_email=v2_user.email,
                status=Vendor.Status.ACTIVE, created_by=admin
            )
            v3 = Vendor.objects.create(
                user=v3_user, company_name='OfficePro Solutions', gst_number='22CCCCC0000C1Z5',
                category=Vendor.Category.STATIONERY, contact_email=v3_user.email,
                status=Vendor.Status.ACTIVE, created_by=admin
            )
            v4 = Vendor.objects.create(
                user=v4_user, company_name='Global Materials Co', gst_number='22DDDDD0000D1Z5',
                category=Vendor.Category.RAW_MATERIALS, contact_email=v4_user.email,
                status=Vendor.Status.PENDING, created_by=admin
            )

            # Workflow 1: Complete (RFQ -> Quote -> Approve -> PO -> Invoice)
            rfq1 = RFQ.objects.create(
                title='Q3 IT Equipment Upgrade',
                category=Vendor.Category.IT_HARDWARE,
                deadline=timezone.now() + timezone.timedelta(days=7),
                status=RFQ.Status.PUBLISHED,
                created_by=officer
            )
            rfq1.vendors.set([v2])
            
            r1_i1 = RFQItem.objects.create(rfq=rfq1, item_name='ThinkPad Laptops', quantity=20, unit='pcs')
            r1_i2 = RFQItem.objects.create(rfq=rfq1, item_name='27" Monitors', quantity=20, unit='pcs')

            q1 = Quotation.objects.create(
                rfq=rfq1, vendor=v2, status=Quotation.Status.SELECTED,
                delivery_timeline='10 days', notes='Discount included',
                submitted_at=timezone.now()
            )
            q1_i1 = QuotationItem.objects.create(quotation=q1, rfq_item=r1_i1, item_name=r1_i1.item_name, quantity=20, unit_price=Decimal('85000.00'), tax_percent=Decimal('18'))
            q1_i2 = QuotationItem.objects.create(quotation=q1, rfq_item=r1_i2, item_name=r1_i2.item_name, quantity=20, unit_price=Decimal('15000.00'), tax_percent=Decimal('18'))
            q1.recalculate_total()

            app1 = Approval.objects.create(
                quotation=q1, status=Approval.Status.APPROVED,
                remarks='Approved for Q3 budget', initiated_by=v2_user, approved_by=approver, decided_at=timezone.now()
            )

            po1 = PurchaseOrder.objects.create(
                approval=app1, vendor=v2, rfq=rfq1,
                total_amount=q1.total_amount, status=PurchaseOrder.Status.COMPLETED,
                notes='Standard PO Terms apply', created_by=approver
            )
            
            inv1 = Invoice.objects.create(
                purchase_order=po1, vendor=v2,
                subtotal=po1.total_amount, due_date=timezone.now() + timezone.timedelta(days=30),
                notes='Net 30 terms', created_by=officer, status=Invoice.Status.PAID
            )

            # Workflow 2: In-Progress
            rfq2 = RFQ.objects.create(
                title='New Office Chairs',
                category=Vendor.Category.FURNITURE,
                deadline=timezone.now() + timezone.timedelta(days=14),
                status=RFQ.Status.PUBLISHED,
                created_by=officer
            )
            rfq2.vendors.set([v1])
            RFQItem.objects.create(rfq=rfq2, item_name='Ergonomic Chair', quantity=50, unit='pcs')
            
            q2 = Quotation.objects.create(
                rfq=rfq2, vendor=v1, status=Quotation.Status.SUBMITTED,
                delivery_timeline='20 days', submitted_at=timezone.now()
            )
            q2_i1 = QuotationItem.objects.create(quotation=q2, item_name='Ergonomic Chair', quantity=50, unit_price=Decimal('4500.00'), tax_percent=Decimal('18'))
            q2.recalculate_total()
            
            Approval.objects.create(
                quotation=q2, status=Approval.Status.PENDING, initiated_by=v1_user
            )

            self.stdout.write(self.style.SUCCESS('Successfully seeded demo data.'))
