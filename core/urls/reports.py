"""
Report URLs.
"""
from django.urls import path
from core.views.reports import DashboardStatsView, SpendByCategoryView, TopVendorsView, MonthlyTrendView

urlpatterns = [
    path('dashboard/', DashboardStatsView.as_view(), name='report-dashboard'),
    path('spend-by-category/', SpendByCategoryView.as_view(), name='report-category-spend'),
    path('top-vendors/', TopVendorsView.as_view(), name='report-top-vendors'),
    path('monthly-trend/', MonthlyTrendView.as_view(), name='report-monthly-trend'),
]
