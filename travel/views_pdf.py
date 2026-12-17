import os
from django.conf import settings
from django.http import HttpResponse
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated

from .models import TravelRequest

NESPAK_MAROON = "#9B1B30"
DARK = "#1F2430"
GREY_LINE = "#8A8F98"
LIGHT_FILL = "#F5F2F3"


class TravelRequestPDFView(APIView):
    """Official printable PDF of a travel request (NesPak letterhead format).

    Access rules:
      - ADMIN: always allowed.
      - Employee who owns the request: always allowed.
      - Chain members (Team Lead / M&C / Construction Manager): allowed once the
        request has been approved by the Construction Manager (final approval).
    """

    permission_classes = [IsAuthenticated]

    CHAIN_ROLES = ('TEAM_LEAD', 'MONITORING_CONTROL', 'CONSTRUCTION_MANAGER')
    CM_APPROVED_STATUSES = ('APPROVED_BY_CONSTRUCTION', 'COMPLETED')

    def get(self, request, pk):
        try:
            travel_request = TravelRequest.objects.select_related(
                "employee", "place_site", "mode_of_travel", "accommodation"
            ).prefetch_related("approvals__approver").get(pk=pk)
        except TravelRequest.DoesNotExist:
            from django.http import JsonResponse
            return JsonResponse({"error": "Not found"}, status=404)

        user = request.user
        is_owner = travel_request.employee_id == user.id
        is_admin = user.role == 'ADMIN'
        is_chain_member = user.role in self.CHAIN_ROLES
        chain_has_role = travel_request.approvals.filter(role=user.role).exists()
        approved_by_cm = travel_request.status in self.CM_APPROVED_STATUSES
        # Vehicle Section / GM may download once a vehicle has been assigned
        # (their details are printed in Section 3 of the form).
        has_vehicle_assignment = hasattr(travel_request, 'vehicle_assignment')

        allowed = (
            is_admin
            or is_owner
            or (is_chain_member and chain_has_role and approved_by_cm)
            or (user.role in ('VEHICLE_SECTION', 'GM') and has_vehicle_assignment)
        )
        if not allowed:
            from django.http import JsonResponse
            return JsonResponse(
                {"error": "You do not have permission to download this document"},
                status=403)

        from reportlab.lib.pagesizes import A4
        from reportlab.lib.styles import ParagraphStyle
        from reportlab.lib.units import cm, mm
        from reportlab.lib import colors
        from reportlab.lib.enums import TA_CENTER, TA_JUSTIFY
        from reportlab.platypus import (
            BaseDocTemplate, Frame, PageTemplate, Paragraph, Spacer, Table,
            TableStyle, Image,
        )

        page_w, page_h = A4
        margin = 1.6 * cm
        content_w = page_w - 2 * margin
        buffer = __import__("io").BytesIO()

        def draw_page(canvas, doc):
            canvas.saveState()
            # White logo panel on the left so the logo blends cleanly
            logo_size = 2.4 * cm
            panel_w = logo_size + 2.8 * cm
            canvas.setFillColor(colors.white)
            canvas.rect(0, page_h - 3.1 * cm, panel_w, 3.1 * cm, stroke=0, fill=1)
            # Header band (maroon) beside the logo panel
            canvas.setFillColor(colors.HexColor(NESPAK_MAROON))
            canvas.rect(panel_w, page_h - 3.1 * cm, page_w - panel_w, 3.1 * cm, stroke=0, fill=1)
            # Logo image on the white panel (auto-appears when the file exists)
            logo_path = os.path.join(settings.BASE_DIR, "backend", "static", "nespak-logo.png")
            if os.path.exists(logo_path):
                try:
                    canvas.drawImage(logo_path, 0.55 * cm, page_h - 2.8 * cm,
                                     width=logo_size, height=logo_size,
                                     preserveAspectRatio=True, mask="auto")
                except Exception:
                    pass
            # Form code and rev: left side of the maroon band, clear of the logo
            canvas.setFillColor(colors.white)
            canvas.setFont("Helvetica-Bold", 9)
            canvas.drawString(panel_w + 0.8 * cm, page_h - 1.35 * cm, "FORM: NP-IEI-TR-01")
            canvas.setFont("Helvetica", 8)
            canvas.drawString(panel_w + 0.8 * cm, page_h - 1.90 * cm, "Rev. 01")
            # Right side: title in two lines
            canvas.setFont("Helvetica-Bold", 13)
            canvas.drawRightString(page_w - margin, page_h - 1.45 * cm, "Travel Approval Form")
            canvas.setFont("Helvetica", 9.5)
            canvas.drawRightString(page_w - margin, page_h - 2.05 * cm, "IEI Division, NESPAK")
            # Title bar
            canvas.setFillColor(colors.HexColor(DARK))
            canvas.rect(0, page_h - 4.15 * cm, page_w, 1.05 * cm, stroke=0, fill=1)
            canvas.setFillColor(colors.white)
            canvas.setFont("Helvetica-Bold", 12.5)
            canvas.drawCentredString(page_w / 2, page_h - 3.85 * cm, "PRIOR APPROVAL FOR TRAVELLING")
            # Footer
            canvas.setStrokeColor(colors.HexColor(GREY_LINE))
            canvas.setLineWidth(0.6)
            canvas.line(margin, 1.55 * cm, page_w - margin, 1.55 * cm)
            canvas.setFillColor(colors.HexColor(DARK))
            canvas.setFont("Helvetica", 7.5)
            canvas.drawString(margin, 1.15 * cm,
                              "This document is generated from the NESPAK Travel Management System and is valid for official record once signed.")
            canvas.drawRightString(page_w - margin, 1.15 * cm,
                                   f"Page {doc.page}")
            canvas.restoreState()

        doc = BaseDocTemplate(buffer, pagesize=A4,
                              leftMargin=margin, rightMargin=margin,
                              topMargin=4.6 * cm, bottomMargin=1.9 * cm,
                              title=f"Travel Request #{travel_request.id}",
                              author="NESPAK")
        frame = Frame(margin, 1.9 * cm, content_w, page_h - 4.6 * cm - 1.9 * cm, id="body")
        doc.addPageTemplates([PageTemplate(id="page", frames=[frame], onPage=draw_page)])

        def para(text, size=10, bold=False, color=DARK, align=None, space=0):
            style = ParagraphStyle(
                "p", fontName="Helvetica-Bold" if bold else "Helvetica",
                fontSize=size, leading=size * 1.35,
                textColor=colors.HexColor(color),
                alignment=align if align is not None else 0,
                spaceAfter=space,
            )
            return Paragraph(text, style)

        def info_table(rows, first_w=4.6 * cm):
            data = [[para(f"<b>{k}</b>", 9.5), para(str(v), 9.5)] for k, v in rows]
            t = Table(data, colWidths=[first_w, content_w - first_w], hAlign="LEFT")
            t.setStyle(TableStyle([
                ("GRID", (0, 0), (-1, -1), 0.6, colors.HexColor(GREY_LINE)),
                ("BACKGROUND", (0, 0), (0, -1), colors.HexColor(LIGHT_FILL)),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("LEFTPADDING", (0, 0), (-1, -1), 7),
                ("RIGHTPADDING", (0, 0), (-1, -1), 7),
                ("TOPPADDING", (0, 0), (-1, -1), 5),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
            ]))
            return t

        def section_heading(text):
            t = Table([[para(f"<b>{text}</b>", 10.5, color='#FFFFFF')]],
                      colWidths=[content_w])
            t.setStyle(TableStyle([
                ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor(DARK)),
                ("LEFTPADDING", (0, 0), (-1, -1), 8),
                ("TOPPADDING", (0, 0), (-1, -1), 4),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
            ]))
            return t

        emp = travel_request.employee
        status_label = travel_request.get_status_display()

        story = []

        # Reference strip
        ref_rows = [[
            para("<b>Reference No.</b>", 9), para(f"TR-{travel_request.id:05d}", 9),
            para("<b>Date of Submission</b>", 9),
            para(travel_request.created_at.strftime("%d-%b-%Y"), 9),
            para("<b>Status</b>", 9), para(f"<b>{status_label}</b>", 9),
        ]]
        ref = Table(ref_rows, colWidths=[content_w * w for w in (0.15, 0.2, 0.21, 0.16, 0.11, 0.17)])
        ref.setStyle(TableStyle([
            ("GRID", (0, 0), (-1, -1), 0.6, colors.HexColor(GREY_LINE)),
            ("BACKGROUND", (0, 0), (0, -1), colors.HexColor(LIGHT_FILL)),
            ("BACKGROUND", (2, 0), (2, -1), colors.HexColor(LIGHT_FILL)),
            ("BACKGROUND", (4, 0), (4, -1), colors.HexColor(LIGHT_FILL)),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("LEFTPADDING", (0, 0), (-1, -1), 7),
            ("TOPPADDING", (0, 0), (-1, -1), 6),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
        ]))
        story.append(ref)
        story.append(Spacer(1, 14))

        # Section 1 - Employee information
        story.append(section_heading("SECTION 1 — EMPLOYEE INFORMATION"))
        story.append(Spacer(1, 6))
        story.append(info_table([
            ("Name of Employee", emp.full_name or "-"),
            ("Designation", emp.designation or "-"),
            ("Grade", emp.grade or "-"),
            ("Employee Code", emp.employee_code or "-"),
            ("Company / Division", emp.company_name or "-"),
            ("Section / Department", emp.section or "-"),
        ]))
        story.append(Spacer(1, 14))

        # Section 2 - Travel details
        story.append(section_heading("SECTION 2 — TRAVEL DETAILS"))
        story.append(Spacer(1, 6))
        story.append(info_table([
            ("Purpose of Travel", travel_request.purpose or "-"),
            ("Place / Site", travel_request.place_site.name if travel_request.place_site else "-"),
            ("Duration (From)", travel_request.duration_from.strftime("%d-%b-%Y")),
            ("Duration (To)", travel_request.duration_to.strftime("%d-%b-%Y")),
            ("Total Number of Days", str(travel_request.days)),
            ("Mode of Travel", travel_request.mode_of_travel.name if travel_request.mode_of_travel else "-"),
            ("Accommodation", travel_request.accommodation.name if travel_request.accommodation else "-"),
            ("Remarks", travel_request.remarks or "-"),
        ]))
        story.append(Spacer(1, 14))

        # Section 3 - Job number & vehicle assignment (filled by M&C / Vehicle Section)
        va = getattr(travel_request, 'vehicle_assignment', None)
        story.append(section_heading("SECTION 3 — JOB NUMBER & VEHICLE ASSIGNMENT"))
        story.append(Spacer(1, 6))
        story.append(info_table([
            ("Chargeable Job Number", travel_request.chargeable_job_number or "To be filled by Monitoring & Control"),
            ("Vehicle Number", va.vehicle_number if va else "To be assigned by Vehicle Section"),
            ("Vehicle Type", va.vehicle_type if va and va.vehicle_type else "-"),
            ("Driver Name", va.driver_name if va else "-"),
            ("Driver Contact", va.driver_contact if va and va.driver_contact else "-"),
            ("Assigned By", va.assigned_by.full_name if va and va.assigned_by else "-"),
        ]))
        story.append(Spacer(1, 14))

        # Section 4 - Approval / recommendation
        story.append(section_heading("SECTION 4 — APPROVAL & RECOMMENDATION"))
        story.append(Spacer(1, 6))
        head = [para(f"<b>{h}</b>", 9, color='#FFFFFF', align=TA_CENTER)
                for h in ("S. No.", "Approving Authority", "Status", "Date", "Name & Signature")]
        approval_rows = [head]
        for i, step in enumerate(travel_request.approvals.all(), start=1):
            approved = step.status == "APPROVED"
            approval_rows.append([
                para(str(i), 9, align=TA_CENTER),
                para(step.get_role_display(), 9),
                para(step.get_status_display(), 9, bold=True,
                     color="#1B7A3E" if approved else ("#B01212" if step.status == "REJECTED" else DARK),
                     align=TA_CENTER),
                para(step.updated_at.strftime("%d-%b-%Y") if approved else "—", 9, align=TA_CENTER),
                para((step.approver.full_name if step.approver else "") or "", 9, align=TA_CENTER),
            ])
        col_w = [1.1 * cm, 4.4 * cm, 2.6 * cm, 2.4 * cm, content_w - 10.5 * cm]
        t3 = Table(approval_rows, colWidths=col_w, repeatRows=1)
        t3.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor(DARK)),
            ("GRID", (0, 0), (-1, -1), 0.6, colors.HexColor(GREY_LINE)),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("TOPPADDING", (0, 0), (-1, -1), 7),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
            ("LEFTPADDING", (0, 0), (-1, -1), 5),
            ("RIGHTPADDING", (0, 0), (-1, -1), 5),
        ] + [("BACKGROUND", (0, i), (-1, i), colors.HexColor(LIGHT_FILL))
             for i in range(2, len(approval_rows), 2)]))
        story.append(t3)
        story.append(Spacer(1, 8))
        story.append(para(
            "Certified that the above travel has been examined and the prior approval of the competent "
            "authority is hereby accorded, subject to the prevailing NESPAK travel policy and admissibility rules.",
            8.5, color="#444A55", align=TA_JUSTIFY))

        doc.build(story)
        buffer.seek(0)

        response = HttpResponse(buffer.getvalue(), content_type="application/pdf")
        response["Content-Disposition"] = f'inline; filename="NESPAK_Travel_Request_{travel_request.id}.pdf"'
        return response
