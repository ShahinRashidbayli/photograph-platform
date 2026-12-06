import java.awt.AlphaComposite;
import java.awt.Color;
import java.awt.Font;
import java.awt.Graphics2D;
import java.awt.Image;
import java.awt.RenderingHints;
import java.awt.geom.AffineTransform;
import java.awt.image.BufferedImage;
import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import javax.imageio.IIOImage;
import javax.imageio.ImageIO;
import javax.imageio.ImageWriteParam;
import javax.imageio.ImageWriter;
import javax.imageio.stream.ImageOutputStream;

/**
 * Renders the files behind the demo galleries and portfolio for
 * {@code scripts/seed-demo-media.sh}. Not part of the application.
 *
 * <p>Usage: {@code java SeedDemoMedia.java <srcDir> <outDir> <label>}. For each
 * {@code <srcDir>/<name>.jpg} (or {@code .png}, which is re-encoded as the
 * original: Linux's {@code dwebp} cannot write JPEG) it writes {@code <outDir>/<name>/} with
 * {@code orig.jpg}, {@code thumb.jpg}, {@code wm.jpg} and {@code wmthumb.jpg}.
 *
 * <p>The API makes these derivatives itself when a photo is uploaded through
 * it, but the seed writes rows straight into the database, so nothing would
 * ever render them. The look follows the API's own code — thumbnails as
 * {@code ThumbnailService} (400 px, quality 0.85), the watermark as
 * {@code WatermarkRenderer} (the label tiled diagonally at low alpha) — so a
 * seeded gallery looks like an uploaded one. A standalone copy rather than a
 * call into those classes: they need the Spring context and Thumbnailator on
 * the classpath, and this has to run with nothing but a JDK.
 */
public class SeedDemoMedia {

    private static final int THUMB_MAX_DIM = 400;
    private static final float THUMB_QUALITY = 0.85f;
    private static final int WATERMARK_MAX_EDGE = 2400;
    private static final float WATERMARK_QUALITY = 0.88f;
    private static final float ORIGINAL_QUALITY = 0.90f;

    private static final double ANGLE_DEGREES = -30.0;
    private static final double FONT_SCALE = 0.045;
    private static final int MIN_FONT_PX = 14;
    private static final double TILE_GAP_X = 1.6;
    private static final double TILE_GAP_Y = 4.0;
    private static final float TEXT_ALPHA = 0.28f;
    private static final float SHADOW_ALPHA = 0.20f;

    public static void main(String[] args) throws IOException {
        if (args.length != 3) {
            System.err.println("usage: java SeedDemoMedia.java <srcDir> <outDir> <label>");
            System.exit(2);
        }
        Path src = Path.of(args[0]);
        Path out = Path.of(args[1]);
        String label = args[2];

        File[] sources = src.toFile().listFiles((dir, name) -> name.endsWith(".jpg") || name.endsWith(".png"));
        if (sources == null || sources.length == 0) {
            throw new IOException("No .jpg or .png files in " + src);
        }
        for (File file : sources) {
            String fileName = file.getName();
            String name = fileName.substring(0, fileName.lastIndexOf('.'));
            BufferedImage image = ImageIO.read(file);
            if (image == null) {
                throw new IOException("Could not decode " + file);
            }
            Path dir = Files.createDirectories(out.resolve(name));
            if (fileName.endsWith(".jpg")) {
                Files.copy(file.toPath(), dir.resolve("orig.jpg"), StandardCopyOption.REPLACE_EXISTING);
            } else {
                // Through scaleToFit (a no-op at this size) for its RGB canvas:
                // a PNG with alpha cannot be written as JPEG.
                writeJpeg(scaleToFit(image, Integer.MAX_VALUE), dir.resolve("orig.jpg"), ORIGINAL_QUALITY);
            }
            writeJpeg(thumbnail(image), dir.resolve("thumb.jpg"), THUMB_QUALITY);
            BufferedImage marked = watermark(image, label);
            writeJpeg(marked, dir.resolve("wm.jpg"), WATERMARK_QUALITY);
            writeJpeg(thumbnail(marked), dir.resolve("wmthumb.jpg"), THUMB_QUALITY);
        }
    }

    private static BufferedImage thumbnail(BufferedImage source) {
        return scaleToFit(source, THUMB_MAX_DIM);
    }

    private static BufferedImage watermark(BufferedImage source, String text) {
        BufferedImage scaled = scaleToFit(source, WATERMARK_MAX_EDGE);
        int width = scaled.getWidth();
        int height = scaled.getHeight();
        BufferedImage canvas = new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = canvas.createGraphics();
        try {
            g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
            g.setRenderingHint(RenderingHints.KEY_TEXT_ANTIALIASING, RenderingHints.VALUE_TEXT_ANTIALIAS_ON);
            g.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
            g.drawImage(scaled, 0, 0, null);

            int fontSize = Math.max(MIN_FONT_PX, (int) Math.round(Math.min(width, height) * FONT_SCALE));
            g.setFont(new Font(Font.SANS_SERIF, Font.BOLD, fontSize));
            int textWidth = g.getFontMetrics().stringWidth(text);
            int stepX = (int) Math.round(textWidth + fontSize * TILE_GAP_X);
            int stepY = (int) Math.round(fontSize * TILE_GAP_Y);

            AffineTransform original = g.getTransform();
            g.rotate(Math.toRadians(ANGLE_DEGREES), width / 2.0, height / 2.0);
            int overscan = Math.max(width, height);
            for (int y = -overscan; y < height + overscan; y += stepY) {
                int rowIndex = Math.floorDiv(y + overscan, stepY);
                int offsetX = (rowIndex % 2 == 0) ? 0 : stepX / 2;
                for (int x = -overscan + offsetX; x < width + overscan; x += stepX) {
                    g.setComposite(AlphaComposite.getInstance(AlphaComposite.SRC_OVER, SHADOW_ALPHA));
                    g.setColor(Color.BLACK);
                    g.drawString(text, x + 2, y + 2);
                    g.setComposite(AlphaComposite.getInstance(AlphaComposite.SRC_OVER, TEXT_ALPHA));
                    g.setColor(Color.WHITE);
                    g.drawString(text, x, y);
                }
            }
            g.setTransform(original);
        } finally {
            g.dispose();
        }
        return canvas;
    }

    private static BufferedImage scaleToFit(BufferedImage source, int maxDim) {
        int w = source.getWidth();
        int h = source.getHeight();
        double scale = Math.min(1.0, (double) maxDim / Math.max(w, h));
        int tw = Math.max(1, (int) Math.round(w * scale));
        int th = Math.max(1, (int) Math.round(h * scale));
        Image smooth = scale == 1.0 ? source : source.getScaledInstance(tw, th, Image.SCALE_SMOOTH);
        BufferedImage target = new BufferedImage(tw, th, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = target.createGraphics();
        try {
            g.drawImage(smooth, 0, 0, null);
        } finally {
            g.dispose();
        }
        return target;
    }

    private static void writeJpeg(BufferedImage image, Path target, float quality) throws IOException {
        ImageWriter writer = ImageIO.getImageWritersByFormatName("jpg").next();
        ImageWriteParam param = writer.getDefaultWriteParam();
        param.setCompressionMode(ImageWriteParam.MODE_EXPLICIT);
        param.setCompressionQuality(quality);
        Files.deleteIfExists(target);
        try (ImageOutputStream stream = ImageIO.createImageOutputStream(target.toFile())) {
            writer.setOutput(stream);
            writer.write(null, new IIOImage(image, null, null), param);
        } finally {
            writer.dispose();
        }
    }
}
