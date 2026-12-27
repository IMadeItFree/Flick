package app.flick.gallery;

/** Conservative sharpness heuristic for downsampled images. It never selects files. */
final class Focus {
    static boolean isSoft(int[] pixels,int w,int h){
        for(int i=0;i<pixels.length;i++){
            int p=pixels[i];pixels[i]=((p>>16&255)*77+(p>>8&255)*150+(p&255)*29)>>8;
        }
        double sum=0,square=0,n=0;
        for(int y=h/10;y<h-h/10;y++)for(int x=w/10;x<w-w/10;x++){
            int i=y*w+x;
            int l=4*pixels[i]-pixels[i-1]-pixels[i+1]-pixels[i-w]-pixels[i+w];
            sum+=l;square+=(double)l*l;n++;
        }
        return square/n-(sum/n)*(sum/n)<62;
    }
}
