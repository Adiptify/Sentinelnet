from reportlab.lib.pagesizes import letter
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib import colors
from io import BytesIO
from app.models.simulation import Session
from app.services.ai_service import _offline_answer

async def generate_pdf(session: Session) -> bytes:
    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=letter,
        rightMargin=54,
        leftMargin=54,
        topMargin=54,
        bottomMargin=54
    )
    styles = getSampleStyleSheet()
    
    # Custom Styles
    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Heading1'],
        fontName='Helvetica-Bold',
        fontSize=22,
        leading=26,
        textColor=colors.HexColor('#00B4D8'),
        spaceAfter=15
    )
    h2_style = ParagraphStyle(
        'DocH2',
        parent=styles['Heading2'],
        fontName='Helvetica-Bold',
        fontSize=14,
        leading=18,
        textColor=colors.HexColor('#0A1628'),
        spaceBefore=12,
        spaceAfter=6,
        keepWithNext=True
    )
    normal_style = ParagraphStyle(
        'DocNormal',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=10,
        leading=14,
        textColor=colors.HexColor('#334155'),
        spaceAfter=8
    )
    code_style = ParagraphStyle(
        'DocCode',
        parent=styles['Code'],
        fontName='Courier',
        fontSize=9,
        leading=11,
        textColor=colors.HexColor('#0F1E35'),
        spaceAfter=6
    )

    story = []

    # Title
    story.append(Paragraph("Sentinel Home SOC — Security Report", title_style))
    story.append(Paragraph(f"Generated on {session.started_at}", normal_style))
    story.append(Spacer(1, 10))

    # Metadata Summary Table
    summary_data = [
        [Paragraph("<b>Attribute</b>", normal_style), Paragraph("<b>Value</b>", normal_style)],
        [Paragraph("Simulation Session ID", normal_style), Paragraph(session.id, code_style)],
        [Paragraph("Deception Scenario", normal_style), Paragraph(session.scenario_id.upper(), normal_style)],
        [Paragraph("Playback Speed", normal_style), Paragraph(f"{session.speed}x", normal_style)],
        [Paragraph("Seeded Random Value", normal_style), Paragraph(str(session.seed), normal_style)],
        [Paragraph("Alerts Logged", normal_style), Paragraph(str(len(session.alerts)), normal_style)],
        [Paragraph("Total Events Recv", normal_style), Paragraph(str(len(session.events)), normal_style)],
    ]
    summary_table = Table(summary_data, colWidths=[150, 350])
    summary_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (1,0), colors.HexColor('#E2E8F0')),
        ('ALIGN', (0,0), (-1,-1), 'LEFT'),
        ('BOTTOMPADDING', (0,0), (-1,-1), 4),
        ('TOPPADDING', (0,0), (-1,-1), 4),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#CBD5E1')),
    ]))
    story.append(summary_table)
    story.append(Spacer(1, 15))

    # Section 1: Triggered Canaries / Deception Alerts
    story.append(Paragraph("Triggered Canaries", h2_style))
    if not session.alerts:
        story.append(Paragraph("No deception alerts triggered during this simulation.", normal_style))
    else:
        alerts_data = [
            [Paragraph("<b>Timestamp</b>", normal_style), Paragraph("<b>Device Label</b>", normal_style), Paragraph("<b>Canary Type</b>", normal_style)]
        ]
        for a in session.alerts:
            # Format time
            ts_str = str(a.get('timestamp', ''))
            if len(ts_str) > 10:
                import datetime
                ts_str = datetime.datetime.fromtimestamp(int(ts_str)/1000).strftime('%H:%M:%S')
            alerts_data.append([
                Paragraph(ts_str, normal_style),
                Paragraph(a.get('device_label', 'Unknown Device'), normal_style),
                Paragraph(a.get('canary_type', 'Unknown Type').upper(), normal_style)
            ])
        alerts_table = Table(alerts_data, colWidths=[100, 200, 200])
        alerts_table.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#F87171')),
            ('TEXTCOLOR', (0,0), (-1,0), colors.white),
            ('BOTTOMPADDING', (0,0), (-1,-1), 4),
            ('TOPPADDING', (0,0), (-1,-1), 4),
            ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#FCA5A5')),
        ]))
        story.append(alerts_table)
    story.append(Spacer(1, 15))

    # Section 2: Attack Timeline
    story.append(Paragraph("Attack Timeline", h2_style))
    if not session.events:
        story.append(Paragraph("No events captured.", normal_style))
    else:
        timeline_data = [
            [Paragraph("<b>Time Offset</b>", normal_style), Paragraph("<b>Source → Target</b>", normal_style), Paragraph("<b>Event Name</b>", normal_style), Paragraph("<b>Severity</b>", normal_style)]
        ]
        for e in session.events:
            offset_sec = f"+{(e.time_ms / 1000):.1f}s"
            sev_color = '#00B4D8' if e.severity == 'INFO' else '#FFC857' if e.severity == 'WARNING' else '#E63946'
            
            timeline_data.append([
                Paragraph(offset_sec, normal_style),
                Paragraph(f"{e.source} → {e.target}", code_style),
                Paragraph(e.event, normal_style),
                Paragraph(f"<font color='{sev_color}'><b>{e.severity}</b></font>", normal_style)
            ])
        
        timeline_table = Table(timeline_data, colWidths=[70, 150, 210, 70])
        timeline_table.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#E2E8F0')),
            ('ALIGN', (0,0), (-1,-1), 'LEFT'),
            ('BOTTOMPADDING', (0,0), (-1,-1), 4),
            ('TOPPADDING', (0,0), (-1,-1), 4),
            ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#CBD5E1')),
        ]))
        story.append(timeline_table)
    story.append(Spacer(1, 15))

    # Section 3: AI Analysis / Incident Narrative
    story.append(Paragraph("AI Analysis & Incident Narrative", h2_style))
    
    # Generate offline narrative based on answers
    q1 = "Why was isolated?"
    q2 = "Which canary was most effective?"
    q3 = "How did the attacker move laterally?"
    
    narrative_1 = _offline_answer(session.scenario_id, q1)
    narrative_2 = _offline_answer(session.scenario_id, q2)
    narrative_3 = _offline_answer(session.scenario_id, q3)
    
    narrative_text = (
        f"<b>Incident Isolation Assessment:</b><br/>{narrative_1}<br/><br/>"
        f"<b>Deception Efficacy Analysis:</b><br/>{narrative_2}<br/><br/>"
        f"<b>Attack Propagation Vectors:</b><br/>{narrative_3}"
    )
    story.append(Paragraph(narrative_text, normal_style))

    # Build PDF
    doc.build(story)
    pdf_bytes = buffer.getvalue()
    buffer.close()
    return pdf_bytes
