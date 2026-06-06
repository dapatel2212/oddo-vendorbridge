"""
core.views — API views for VendorBridge.
"""

from core.views.auth import (  # noqa: F401
    RegisterView,
    LoginView,
    LogoutView,
    UserProfileView,
    ChangePasswordView,
)
from core.views.vendor import (  # noqa: F401
    VendorListCreateView,
    VendorDetailView,
    VendorStatusView,
    VendorDropdownView,
)
