import 'package:flutter_test/flutter_test.dart';
import 'package:skypool/model.dart';
void main(){
 test('full aircraft awaits approval',(){final f=reserveFlight({'capacity':12,'reserved':8,'status':'filling'},4);expect(f['reserved'],12);expect(f['status'],'awaiting_operator');expect(()=>reserveFlight(f,1),throwsException);});
 test('unverified inventory is never offered',(){expect(isVerifiedOffer(null),false);expect(isVerifiedOffer({'capacity':12,'reserved':0,'status':'filling'}),false);});
 test('both return legs must be confirmed',(){expect(bookingStatus([{'status':'confirmed'},{'status':'filling'}]),'provisional');expect(bookingStatus([{'status':'confirmed'},{'status':'confirmed'} ]),'payment_due');});
}
