"""Build both original PDFs from the same checked questions as the practice component. Requires reportlab."""
import json
from reportlab.pdfgen.canvas import Canvas
from reportlab.lib.pagesizes import A4
from reportlab.lib.colors import HexColor
from reportlab.lib.utils import simpleSplit
from pathlib import Path
items=json.loads(Path("src/lib/free-topic.json").read_text())
for fr,slug in enumerate(["percentages","pourcentages"]):
 c=Canvas(f"public/{slug}.pdf",pagesize=A4,invariant=True)
 c.setAuthor("StudySpark")
 c.setTitle("StudySpark | "+slug.title())
 for page in range(2):
  c.setFillColor(HexColor("#104e43"));c.rect(0,738,596,105,fill=1,stroke=0)
  c.setFillColorRGB(1,1,1);c.setFont("Helvetica-Bold",12);c.drawString(37,804,"StudySpark   /   Cameroun" if fr else "StudySpark   /   Cameroon")
  c.setFont("Times-Bold",26);c.drawString(37,762,slug.title()+"    /    "+(["Exercices","Corrigé"][page] if fr else ["Practice","Worked answers"][page]))
  c.setFillColor(HexColor("#18443c"));c.setFont("Helvetica",10)
  c.drawString(37,710, (["Entoure une seule réponse. Garde tes calculs. Un point par réponse correcte.","Corrige ton raisonnement avant de refaire les questions manquées."] if fr else ["Circle one answer. Keep your working. Award one mark per correct answer.","Check the method, then repeat any missed questions without looking at this page."])[page])
  for i,row in enumerate(items):
   y=667-i*78
   c.setFillColor(HexColor("#104e43"));c.setFont("Helvetica-Bold",12)
   c.drawString(37,y,str(i+1)+("   "+"ABCD"[row[3]] if page else "."))
   c.setFillColor(HexColor("#162c30"));c.setFont("Helvetica",11)
   lines=simpleSplit(row[4*page+fr],"Helvetica",11,466)
   assert len(lines)<=3
   for j,line in enumerate(lines): c.drawString(82,y-15*j,line)
   if not page:
    c.setFont("Helvetica-Bold",10)
    for j,v in enumerate(row[2]):c.drawString(82+114*j,y-40,"ABCD"[j]+".  "+v)
   c.setStrokeColor(HexColor("#cddcd7"));c.line(36,y-57,558,y-57)
  c.setFont("Helvetica",9);c.drawString(37,35,"studysparkedu.com    /    "+("Exercices originaux, hors épreuve officielle" if fr else "Original practice, independent of official exam papers"));c.drawRightString(550,35,str(page+1)+" / 2")
  c.showPage()
 c.save()
