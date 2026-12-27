import 'airport_directory.dart';
import 'model.dart';

class NetworkPainter extends UKMapPainter {
  NetworkPainter(Catalog catalog, String from, String to)
      : super(
          catalog.coastlines,
          catalog.airports,
          from: from,
          to: to,
          dark: true,
        );
}
