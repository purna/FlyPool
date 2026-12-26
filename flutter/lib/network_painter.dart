import 'package:flutter/material.dart';
import 'model.dart';
const mint=Color(0xffd3f3dd);
class NetworkPainter extends CustomPainter{
  final Catalog catalog;final String from,to;
  NetworkPainter(this.catalog,this.from,this.to);
  @override void paint(Canvas canvas,Size size){
    Offset point(double lon,double lat)=>Offset(size.width*(lon+8)/11,size.height*(59-lat)/10);
    final outline=[[-5.7,50.1],[-4.5,50.2],[-3.6,50.3],[-2.0,50.6],[-0.2,50.7],[1.4,51.2],[1.7,52.4],[0.3,53.0],[-0.1,54.2],[-1.8,55.8],[-2.1,56.5],[-1.8,57.5],[-3.1,58.4],[-5.1,58.6],[-5.7,57.9],[-5.5,56.6],[-5.8,55.5],[-4.7,54.8],[-3.8,54.4],[-3.2,53.4],[-4.7,53.3],[-4.8,52.1],[-5.4,51.8],[-3.4,51.5],[-3.0,51.2],[-4.3,51.1],[-5.7,50.1]];
    final path=Path();for(var i=0;i<outline.length;i++){final p=point(outline[i][0],outline[i][1]);if(i==0){path.moveTo(p.dx,p.dy);}else{path.lineTo(p.dx,p.dy);}}path.close();
    canvas.drawPath(path,Paint()..color=const Color(0xff386962));
    canvas.drawPath(path,Paint()..color=const Color(0xff80a69b)..style=PaintingStyle.stroke..strokeWidth=1);
    Offset airportPoint(Json a)=>point((a['lon'] as num).toDouble(),(a['lat'] as num).toDouble());
    final source=catalog.airports.firstWhere((a)=>a['id']==from),target=catalog.airports.firstWhere((a)=>a['id']==to);
    bool located(Json p)=>p['lat'] is num&&p['lon'] is num;
    if(located(source)&&located(target)){final a=airportPoint(source),b=airportPoint(target);final line=Path()..moveTo(a.dx,a.dy)..quadraticBezierTo((a.dx+b.dx)/2,(a.dy<b.dy?a.dy:b.dy)-25,b.dx,b.dy);canvas.drawPath(line,Paint()..color=mint..style=PaintingStyle.stroke..strokeWidth=2);}
    for(final p in catalog.airports.where(located)){final active=p['id']==from||p['id']==to;canvas.drawCircle(airportPoint(p),active?4:2,Paint()..color=active?mint:const Color(0xff8eada6));}
  }
  @override bool shouldRepaint(NetworkPainter old)=>old.from!=from||old.to!=to;
}
