from fastapi import APIRouter, HTTPException, Query, Response
from app.services import simulation_engine, report_service
import logging

logger = logging.getLogger(__name__)

router = APIRouter()

@router.get('/pdf')
async def get_pdf_report(session_id: str = Query(...)):
    session = await simulation_engine.get_session_state(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Simulation session not found.")
        
    try:
        # Generate the ReportLab PDF binary bytes
        pdf_bytes = await report_service.generate_pdf(session)
        
        return Response(
            content=pdf_bytes,
            media_type='application/pdf',
            headers={
                'Content-Disposition': f'attachment; filename="canary_guardian_report_{session_id[:8]}.pdf"'
            }
        )
    except Exception as e:
        logger.error(f"Error generating PDF report for session {session_id}: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Failed to generate report: {str(e)}")
