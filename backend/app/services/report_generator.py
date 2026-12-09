import os
import logging
from typing import List, Dict, Any, Optional
from datetime import datetime
from sqlalchemy.orm import Session
from reportlab.lib.pagesizes import letter, A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak
from reportlab.lib import colors
from docx import Document as DocxDocument
from docx.shared import Inches, Pt, Cm
from docx.enum.text import WD_ALIGN_PARAGRAPH
from app.database.models import Document, Summary, Report
from app.core.config import settings

logger = logging.getLogger("researchmind.report_generator")


def _get_gemini_service():
    """Lazy import of gemini_service to avoid protobuf issues on Python 3.14."""
    from app.services.gemini_service import gemini_service
    return gemini_service


REPORT_SYSTEM_PROMPT = """You are ResearchMind AI, an expert academic research assistant. Generate a comprehensive research report based on the provided papers and analyses.

The report should include:
1. **Executive Summary** - High-level overview of the research landscape
2. **Introduction** - Context and scope of the report
3. **Paper Overviews** - Brief summary of each analyzed paper
4. **Comparative Analysis** - Key comparisons (if multiple papers)
5. **Key Insights & Findings** - Most important findings across papers
6. **Research Gaps & Future Directions** - Identified gaps and opportunities
7. **Conclusion** - Summary and implications
8. **References** - List of analyzed papers

Write in formal academic style. Base content ONLY on provided materials."""


def generate_report_content(
    db: Session,
    user_id: int,
    document_ids: List[int],
    include_summaries: bool = True,
    include_comparison: bool = False,
    include_analysis: bool = False
) -> str:
    """Generate report content using Gemini."""
    # Get documents
    documents = db.query(Document).filter(
        Document.id.in_(document_ids),
        Document.user_id == user_id
    ).all()
    
    if len(documents) != len(document_ids):
        raise ValueError("Some documents not found or access denied")
    
    # Get summaries if requested
    summaries = {}
    if include_summaries:
        for doc in documents:
            summary = db.query(Summary).filter(
                Summary.document_id == doc.id,
                Summary.user_id == user_id
            ).order_by(Summary.created_at.desc()).first()
            if summary:
                summaries[doc.id] = summary.content
    
    # Build prompt
    prompt_parts = [f"Generate a comprehensive research report for {len(documents)} paper(s).\n"]
    
    for doc in documents:
        prompt_parts.append(f"\n=== PAPER: {doc.filename} ===")
        if doc.id in summaries:
            prompt_parts.append(f"Summary:\n{summaries[doc.id]}")
    
    if include_comparison and len(documents) > 1:
        prompt_parts.append("\n=== INCLUDE COMPARATIVE ANALYSIS ===")
    
    if include_analysis:
        prompt_parts.append("\n=== INCLUDE RESEARCH ANALYSIS ===")
    
    prompt = "\n".join(prompt_parts)
    
    gemini = _get_gemini_service()
    report_text = gemini.generate_structured_response(
        prompt=prompt,
        system_instruction=REPORT_SYSTEM_PROMPT,
        temperature=0.3,
        max_output_tokens=4096
    )
    
    return report_text


def export_report_pdf(report: Report, content: str, output_path: str) -> str:
    """Export report to PDF using ReportLab."""
    doc = SimpleDocTemplate(
        output_path,
        pagesize=A4,
        rightMargin=72,
        leftMargin=72,
        topMargin=72,
        bottomMargin=72
    )
    
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        'CustomTitle',
        parent=styles['Heading1'],
        fontSize=24,
        spaceAfter=30,
        alignment=1  # Center
    )
    heading_style = ParagraphStyle(
        'CustomHeading',
        parent=styles['Heading2'],
        fontSize=16,
        spaceAfter=12,
        spaceBefore=20
    )
    body_style = ParagraphStyle(
        'CustomBody',
        parent=styles['Normal'],
        fontSize=11,
        spaceAfter=10,
        leading=14
    )
    
    story = []
    
    # Title
    story.append(Paragraph(report.title, title_style))
    story.append(Spacer(1, 20))
    
    # Metadata
    meta_style = ParagraphStyle('Meta', parent=styles['Normal'], fontSize=10, textColor=colors.grey)
    story.append(Paragraph(f"Generated: {report.created_at.strftime('%Y-%m-%d %H:%M')}", meta_style))
    story.append(Paragraph(f"Format: {report.format.upper()}", meta_style))
    story.append(Spacer(1, 30))
    
    # Content
    for section in content.split('\n\n'):
        section = section.strip()
        if not section:
            continue
        
        # Check if it's a header
        if section.startswith('#') or section.isupper() or (len(section) < 100 and section.endswith(':')):
            story.append(Paragraph(section.replace('#', '').strip(), heading_style))
        else:
            story.append(Paragraph(section, body_style))
    
    doc.build(story)
    return output_path


def export_report_docx(report: Report, content: str, output_path: str) -> str:
    """Export report to DOCX using python-docx."""
    doc = DocxDocument()
    
    # Set default font
    style = doc.styles['Normal']
    font = style.font
    font.name = 'Calibri'
    font.size = Pt(11)
    
    # Title
    title = doc.add_heading(report.title, level=0)
    title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    
    # Metadata
    meta = doc.add_paragraph()
    meta.add_run(f"Generated: {report.created_at.strftime('%Y-%m-%d %H:%M')}\n").italic = True
    meta.add_run(f"Format: {report.format.upper()}").italic = True
    
    doc.add_paragraph()  # spacer
    
    # Content
    for section in content.split('\n\n'):
        section = section.strip()
        if not section:
            continue
        
        if section.startswith('#'):
            level = section.count('#')
            heading_text = section.replace('#', '').strip()
            doc.add_heading(heading_text, level=min(level, 3))
        elif section.isupper() or (len(section) < 100 and section.endswith(':')):
            doc.add_heading(section.rstrip(':'), level=2)
        else:
            doc.add_paragraph(section)
    
    doc.save(output_path)
    return output_path


def generate_and_save_report(
    db: Session,
    user_id: int,
    title: str,
    document_ids: List[int],
    format: str,
    include_summaries: bool = True,
    include_comparison: bool = False,
    include_analysis: bool = False
) -> Report:
    """Generate and save a research report."""
    # Generate content
    content = generate_report_content(
        db, user_id, document_ids,
        include_summaries, include_comparison, include_analysis
    )
    
    # Create output path
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    safe_title = "".join(c for c in title if c.isalnum() or c in (' ', '-', '_')).strip()
    safe_title = safe_title.replace(' ', '_')[:50]
    filename = f"{safe_title}_{timestamp}.{format}"
    output_path = os.path.join(settings.REPORT_DIR, filename)
    
    # Create a temporary report object for export (will be saved after export)
    temp_report = Report(
        user_id=user_id,
        title=title,
        file_path=output_path,
        format=format,
        content=content,
        created_at=datetime.utcnow()
    )
    
    # Export
    if format == "pdf":
        export_report_pdf(temp_report, content, output_path)
    elif format == "docx":
        export_report_docx(temp_report, content, output_path)
    else:
        raise ValueError(f"Unsupported format: {format}")
    
    # Save to database
    report = Report(
        user_id=user_id,
        title=title,
        file_path=output_path,
        format=format,
        content=content
    )
    db.add(report)
    db.flush()
    
    logger.info(f"Generated report: {output_path}")
    return report