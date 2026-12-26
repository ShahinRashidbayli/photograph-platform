import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;

/**
 * Writes the placeholder PDFs behind the demo invoices for
 * {@code scripts/seed-demo-media.sh}. Not part of the application.
 *
 * <p>Usage: {@code java SeedDemoInvoicePdf.java <invoices.tsv> <outDir>}. Each
 * line of the TSV is {@code number, issuer, buyer, total in cents}; for each it
 * writes {@code <outDir>/<number>.pdf}.
 *
 * <p>The seed inserts invoice rows that point at a PDF, as every issued invoice
 * does, but nothing renders one: {@code InvoicePdfRenderer} needs the Spring
 * context and its templates. A one-page placeholder that says what it is keeps
 * the download links working without passing for a real invoice. Hand-written
 * PDF rather than a library, so this runs with nothing but a JDK.
 */
public class SeedDemoInvoicePdf {

    public static void main(String[] args) throws IOException {
        if (args.length != 2) {
            System.err.println("usage: java SeedDemoInvoicePdf.java <invoices.tsv> <outDir>");
            System.exit(2);
        }
        Path out = Files.createDirectories(Path.of(args[1]));
        for (String row : Files.readAllLines(Path.of(args[0]), StandardCharsets.UTF_8)) {
            if (row.isBlank()) {
                continue;
            }
            String[] f = row.split("\t", -1);
            String number = f[0];
            String issuer = f[1];
            String buyer = f[2];
            long cents = Long.parseLong(f[3]);
            List<String> lines = List.of(
                "Rechnung " + number,
                issuer,
                "an " + buyer,
                String.format("Betrag: %s%d,%02d EUR", cents < 0 ? "-" : "",
                    Math.abs(cents) / 100, Math.abs(cents) % 100),
                "",
                "Demo-Platzhalter aus make seed, kein echtes Dokument.",
                "Rechnungen, die die App ausstellt, rendert InvoicePdfRenderer."
            );
            Files.write(out.resolve(number + ".pdf"), pdf(lines));
        }
    }

    /** One A4 page of Helvetica text, a line each. */
    private static byte[] pdf(List<String> lines) {
        StringBuilder text = new StringBuilder("BT /F1 12 Tf 72 770 Td 18 TL\n");
        for (String line : lines) {
            text.append('(').append(escape(line)).append(") Tj T*\n");
        }
        text.append("ET");
        // WinAnsiEncoding agrees with ISO-8859-1 on every German letter.
        byte[] content = text.toString().getBytes(StandardCharsets.ISO_8859_1);

        List<byte[]> objects = new ArrayList<>();
        objects.add(ascii("<< /Type /Catalog /Pages 2 0 R >>"));
        objects.add(ascii("<< /Type /Pages /Kids [3 0 R] /Count 1 >>"));
        objects.add(ascii("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] "
            + "/Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>"));
        ByteArrayOutputStream stream = new ByteArrayOutputStream();
        stream.writeBytes(ascii("<< /Length " + content.length + " >>\nstream\n"));
        stream.writeBytes(content);
        stream.writeBytes(ascii("\nendstream"));
        objects.add(stream.toByteArray());
        objects.add(ascii("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica "
            + "/Encoding /WinAnsiEncoding >>"));

        ByteArrayOutputStream doc = new ByteArrayOutputStream();
        doc.writeBytes(ascii("%PDF-1.4\n"));
        List<Integer> offsets = new ArrayList<>();
        for (int i = 0; i < objects.size(); i++) {
            offsets.add(doc.size());
            doc.writeBytes(ascii((i + 1) + " 0 obj\n"));
            doc.writeBytes(objects.get(i));
            doc.writeBytes(ascii("\nendobj\n"));
        }
        int xref = doc.size();
        StringBuilder tail = new StringBuilder("xref\n0 " + (objects.size() + 1) + "\n0000000000 65535 f \n");
        for (int offset : offsets) {
            tail.append(String.format("%010d 00000 n \n", offset));
        }
        tail.append("trailer\n<< /Size ").append(objects.size() + 1).append(" /Root 1 0 R >>\n")
            .append("startxref\n").append(xref).append("\n%%EOF\n");
        doc.writeBytes(ascii(tail.toString()));
        return doc.toByteArray();
    }

    private static String escape(String s) {
        return s.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)");
    }

    private static byte[] ascii(String s) {
        return s.getBytes(StandardCharsets.ISO_8859_1);
    }
}
