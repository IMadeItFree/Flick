package app.flick.gallery;
import java.awt.image.BufferedImage;
import java.awt.*;
import javax.imageio.ImageIO;
import java.io.*;
public class FocusTest {
    public static void main(String[] args) throws Exception {
        BufferedImage photo=ImageIO.read(new File(args[0]));
        BufferedImage scaled=new BufferedImage(280,380,BufferedImage.TYPE_INT_RGB);
        Graphics2D g=scaled.createGraphics();
        int[] data=new int[280*380];
        for(int mul: new int[]{1,20}){
            BufferedImage temp=new BufferedImage(280/mul,380/mul,BufferedImage.TYPE_INT_RGB);
            Graphics2D t=temp.createGraphics();
            t.drawImage(photo,0,0,temp.getWidth(),temp.getHeight(),null);
            t.dispose();
            g.setRenderingHint(RenderingHints.KEY_INTERPOLATION,RenderingHints.VALUE_INTERPOLATION_BILINEAR);
            g.drawImage(temp,0,0,280,380,null);scaled.getRGB(0,0,280,380,data,0,280);
            boolean soft=Focus.isSoft(data,280,380);
            System.out.println("Soft suggestion: "+soft);
            if(soft!=(mul==20))throw new AssertionError();
        }
        g.dispose();
    }
}
