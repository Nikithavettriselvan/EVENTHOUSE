from collections import defaultdict
from io import BytesIO
from xml.sax.saxutils import escape

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

NAVY = colors.HexColor("#1e1b4b")
GREEN = colors.HexColor("#16a34a")
RED = colors.HexColor("#dc2626")


def _cell(text, style):
    # escape: name-la < & irundha ReportLab break aagum
    return Paragraph(escape(str(text or "-")), style)


def build_event_report_pdf(event: dict, rows: list[dict]) -> BytesIO:
    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer, pagesize=A4,
        leftMargin=15 * mm, rightMargin=15 * mm,
        topMargin=15 * mm, bottomMargin=15 * mm,
    )
    styles = getSampleStyleSheet()
    small = styles["BodyText"]
    small.fontSize = 9
    h2 = styles["Heading2"]
    h2.textColor = NAVY

    total = len(rows)
    attended = sum(1 for r in rows if r["attended"])
    pct = round(attended * 100 / total) if total else 0

    story = [
        Paragraph(escape(event["title"]), styles["Title"]),
        Paragraph("Event Attendance Report", styles["Heading3"]),
        Spacer(1, 4 * mm),
    ]

    # Event details
    details = [
        ["Type", event["event_type"], "Department", event["department"]],
        ["Venue", event["venue"], "Organizer", event["organizer_name"]],
        ["Date", event["date"], "Capacity", event["capacity"]],
    ]
    t = Table(
        [[_cell(c, small) for c in row] for row in details],
        colWidths=[25 * mm, 55 * mm, 30 * mm, 55 * mm],
    )
    t.setStyle(TableStyle([
        ("GRID", (0, 0), (-1, -1), 0.4, colors.lightgrey),
        ("BACKGROUND", (0, 0), (0, -1), colors.whitesmoke),
        ("BACKGROUND", (2, 0), (2, -1), colors.whitesmoke),
    ]))
    story += [t, Spacer(1, 6 * mm)]

    # Summary
    story.append(Paragraph("Summary", h2))
    summary = Table(
        [["Registered", "Attended", "Absent", "Attendance %"],
         [total, attended, total - attended, f"{pct}%"]],
        colWidths=[45 * mm] * 4,
    )
    summary.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), NAVY),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("ALIGN", (0, 0), (-1, -1), "CENTER"),
        ("FONTSIZE", (0, 1), (-1, 1), 14),
        ("GRID", (0, 0), (-1, -1), 0.4, colors.lightgrey),
    ]))
    story += [summary, Spacer(1, 6 * mm)]

    # Department-wise
    dept = defaultdict(lambda: [0, 0])
    for r in rows:
        d = r["department"] or "Unknown"
        dept[d][0] += 1
        dept[d][1] += 1 if r["attended"] else 0

    story.append(Paragraph("Department-wise Breakdown", h2))
    dept_data = [["Department", "Registered", "Attended", "%"]]
    for d, (reg, att) in sorted(dept.items()):
        dept_data.append([d, reg, att, f"{round(att * 100 / reg)}%"])
    dt = Table(dept_data, colWidths=[70 * mm, 35 * mm, 35 * mm, 25 * mm], repeatRows=1)
    dt.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), NAVY),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("GRID", (0, 0), (-1, -1), 0.4, colors.lightgrey),
    ]))
    story += [dt, Spacer(1, 6 * mm)]

    # Full list
    story.append(Paragraph("Participant List", h2))
    data = [["#", "Name", "Register No.", "Department", "Status"]]
    style_cmds = [
        ("BACKGROUND", (0, 0), (-1, 0), NAVY),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("GRID", (0, 0), (-1, -1), 0.4, colors.lightgrey),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
    ]
    for i, r in enumerate(rows, start=1):
        data.append([
            i,
            _cell(r["name"], small),
            _cell(r["register_number"], small),
            _cell(r["department"], small),
            "Attended" if r["attended"] else "Absent",
        ])
        style_cmds.append(
            ("TEXTCOLOR", (4, i), (4, i), GREEN if r["attended"] else RED)
        )
    lt = Table(
        data,
        colWidths=[10 * mm, 60 * mm, 35 * mm, 45 * mm, 25 * mm],
        repeatRows=1,  # page maarina header repeat aagum
    )
    lt.setStyle(TableStyle(style_cmds))
    story.append(lt)

    doc.build(story)
    buffer.seek(0)
    return buffer