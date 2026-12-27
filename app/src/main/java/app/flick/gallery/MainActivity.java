package app.flick.gallery;

import android.app.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.graphics.*;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.MediaStore;
import android.provider.Settings;
import android.util.Size;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;
import org.json.*;

/** The only renderer origin is an in-memory site served by this Activity. */
public final class MainActivity extends Activity {
    private static final String ORIGIN="https://appassets.androidplatform.net/";
    private static final String IMAGE="android.permission.READ_MEDIA_IMAGES";
    private static final String VIDEO="android.permission.READ_MEDIA_VIDEO";
    private static final String SOME="android.permission.READ_MEDIA_VISUAL_USER_SELECTED";
    private static final String LEGACY="android.permission.READ_EXTERNAL_STORAGE";
    private static final int ASK=10, TRASH=11;
    private FrameLayout root;
    private WebView web;
    private volatile Map<String,Photo> photos = Collections.emptyMap();
    private volatile byte[] index = new byte[0];
    private final ExecutorService loader = Executors.newSingleThreadExecutor();
    private final ExecutorService analyzer = Executors.newSingleThreadExecutor();
    private final AtomicInteger version = new AtomicInteger(), run = new AtomicInteger();
    private volatile boolean visible=false, ready=false, locked=false;
    private Dialog movie;
    private List<String> pending;
    private final Semaphore previewSlots=new Semaphore(2);
    private final android.util.LruCache<String,byte[]> cache = new android.util.LruCache<String,byte[]>(10*1024*1024){
        protected int sizeOf(String k,byte[] bytes){return bytes.length;}
    };

    @Override public void onCreate(Bundle saved){
        super.onCreate(saved);
        getWindow().setDecorFitsSystemWindows(false);
        root=new FrameLayout(this);
        root.setBackgroundColor(Color.rgb(16,16,18));
        root.setOnApplyWindowInsetsListener((v,insets)->{
            Insets i=insets.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout());
            v.setPadding(i.left,i.top,i.right,i.bottom);
            return WindowInsets.CONSUMED;
        });
        setContentView(root);
        if(WebView.getCurrentWebViewPackage()==null){unavailable();return;}
        web=new WebView(this);
        root.addView(web,new FrameLayout.LayoutParams(-1,-1));
        web.setBackgroundColor(Color.rgb(16,16,18));
        WebSettings cfg=web.getSettings();
        cfg.setAllowFileAccess(false);
        cfg.setAllowContentAccess(false);
        cfg.setBlockNetworkLoads(true);
        cfg.setDomStorageEnabled(true);
        cfg.setJavaScriptEnabled(true);
        cfg.setTextZoom(100);
        cfg.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.addJavascriptInterface(new Bridge(),"Phone");
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){return true;}
            @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){
                return serve(r.getUrl());
            }
            @Override public boolean onRenderProcessGone(WebView v,RenderProcessGoneDetail d){
                ready=false;root.removeView(v);v.destroy();web=null;unavailable();return true;
            }
        });
        web.loadUrl(ORIGIN+"index.html");
    }

    private void unavailable(){
        TextView tv=new TextView(this);
        tv.setText("Flick needs Android System WebView. Update it and reopen Flick.");
        tv.setGravity(Gravity.CENTER);tv.setPadding(32,40,32,40);root.addView(tv);
    }

    private WebResourceResponse resp(String type,InputStream stream){
        return new WebResourceResponse(type,type.startsWith("text")?"UTF-8":null,200,"OK",
                Collections.singletonMap("Cache-Control","no-store"),stream);
    }
    private WebResourceResponse serve(Uri uri){
        if(uri.toString().startsWith(ORIGIN))try{
            String p=uri.getPath().substring(1);
            if(p.equals("index.html")||p.equals("app.js")||p.equals("style.css")||p.equals("DM.ttf")){
                String type=p.endsWith("html")?"text/html":p.endsWith("js")?"text/javascript":p.endsWith("css")?"text/css":"font/ttf";
                return resp(type,getAssets().open(p));
            }
            if(p.equals("index"))return resp("application/json",new ByteArrayInputStream(index));
            if(p.startsWith("tile/")||p.startsWith("photo/")){
                Photo f=photos.get(uri.getLastPathSegment());
                if(f!=null && visible) {
                    byte[] bytes=cache.get(p);
                    if(bytes==null) {
                        previewSlots.acquire();
                        try{
                            bytes=cache.get(p);
                            if(bytes==null){
                                int edge=p.startsWith("tile/")?360:1440;
                                Bitmap b=getContentResolver().loadThumbnail(f.uri,new Size(edge,edge),null);
                                ByteArrayOutputStream buffer=new ByteArrayOutputStream();
                                b.compress(Bitmap.CompressFormat.JPEG,edge==360?85:93,buffer);
                                b.recycle();bytes=buffer.toByteArray();cache.put(p,bytes);
                            }
                        }finally{previewSlots.release();}
                    }
                    return resp("image/jpeg", new ByteArrayInputStream(bytes));
                }
            }
        }catch(Exception ignored){}
        return new WebResourceResponse("text/plain","UTF-8",404,"Not found",null,new ByteArrayInputStream(new byte[0]));
    }

    private void send(String js){
        runOnUiThread(()->{if(web!=null&&ready)web.evaluateJavascript("window.FlickApp && FlickApp."+js,null);});
    }
    private boolean granted(String s){ return checkSelfPermission(s)==PackageManager.PERMISSION_GRANTED; }
    private int access(){
        if(Build.VERSION.SDK_INT<33)return granted(LEGACY)?2:0;
        if(granted(IMAGE)&&granted(VIDEO))return 2;
        return granted(IMAGE)||granted(VIDEO)||(Build.VERSION.SDK_INT>=34&&granted(SOME))?1:0;
    }
    private void ask(){
        if(!visible||locked)return;
        String[] permissions=Build.VERSION.SDK_INT>=34?new String[]{IMAGE,VIDEO,SOME}
            :Build.VERSION.SDK_INT>=33?new String[]{IMAGE,VIDEO}:new String[]{LEGACY};
        requestPermissions(permissions,ASK);
    }
    @Override public void onRequestPermissionsResult(int code,String[] labels,int[] grants){
        super.onRequestPermissionsResult(code,labels,grants);
        if(code==ASK&&access()==0)send("denied()");
    }
    @Override protected void onResume(){
        super.onResume();visible=true;
        if(web!=null){web.onResume();if(ready)refresh();}
    }
    @Override protected void onPause(){
        visible=false;version.incrementAndGet();run.incrementAndGet();
        if(web!=null)web.onPause();
        super.onPause();
    }
    @Override protected void onDestroy(){
        version.incrementAndGet();run.incrementAndGet();
        loader.shutdownNow();analyzer.shutdownNow();
        if(movie!=null)movie.dismiss();
        ready=false;
        if(web!=null){root.removeView(web);web.destroy();web=null;}
        cache.evictAll();
        super.onDestroy();
    }
    @Override public void onBackPressed(){
        if(!ready||web==null){super.onBackPressed();return;}
        web.evaluateJavascript("window.FlickApp && FlickApp.back()",result->{
            if(!"true".equals(result))moveTaskToBack(true);
        });
    }
    @Override public void onTrimMemory(int level){
        super.onTrimMemory(level);if(level>=TRIM_MEMORY_RUNNING_LOW)cache.evictAll();
    }

    private static final class Photo {
        String key;Uri uri;long size,time,duration;boolean video,screen;
        Photo(Cursor c,boolean vid,Uri collection){
            video=vid;
            long id=c.getLong(0);
            uri=ContentUris.withAppendedId(collection,id);
            size=c.getLong(1);
            time=c.getLong(2); if(time<=0)time=c.getLong(3)*1000L;
            String name=(c.getString(4)+" "+c.getString(5)).toLowerCase(Locale.ROOT);
            screen=!vid&&(name.contains("screenshot")||name.contains("screen shot")||name.contains("screen_shot")||name.contains("screen-shot")||name.contains("screencapture"));
            duration=vid?c.getLong(7):0;
            key=collection.getPathSegments().get(0)+"_"+(vid?"v":"p")+id+"_"+size+"_"+c.getLong(6);
        }
        JSONArray row(){return new JSONArray().put(key).put(size).put(time).put(video?2:screen?1:0).put(duration);}
    }
    private void refresh(){
        if(!visible||!ready||locked)return;
        int rev=version.incrementAndGet();
        run.incrementAndGet();
        int grant=access();
        if(grant==0){
            photos=Collections.emptyMap();index=new byte[0];cache.evictAll();send("permission()");return;
        }
        loader.execute(()->{
            try{
                Map<String,Photo> all=new LinkedHashMap<>();
                int success=0;
                for(String volume:MediaStore.getExternalVolumeNames(this)){
                    for(boolean vid:new boolean[]{false,true}){
                        Uri col=vid?MediaStore.Video.Media.getContentUri(volume):MediaStore.Images.Media.getContentUri(volume);
                        String[] fields={"_id","_size","datetaken","date_added","_display_name","relative_path","date_modified",vid?"duration":"width"};
                        try(Cursor c=getContentResolver().query(col,fields,"is_trashed=0 AND is_pending=0 AND _size>0",null,null)){
                            if(c==null)continue;
                            while(c.moveToNext()){
                                if(rev!=version.get())return;
                                Photo f=new Photo(c,vid,col);
                                all.put(f.key,f);
                            }
                            success++;
                        }catch(SecurityException denied){/* Partial access may exclude one media type. */}
                    }
                }
                if(success==0)throw new IOException();
                JSONArray rows=new JSONArray();
                for(Photo f:all.values())rows.put(f.row());
                byte[] data=rows.toString().getBytes(StandardCharsets.UTF_8);
                runOnUiThread(()->{
                    if(!visible||rev!=version.get())return;
                    photos=all;index=data;
                    if(grant==1)cache.evictAll();
                    send("load("+grant+","+rev+")");
                });
            }catch(Exception x){
                if(rev==version.get())send("problem('Could not read your library. Check access and try again.')");
            }
        });
    }

    // Size is a prescreen only. Read full bytes for matching sizes and exclude partial reads.
    private String hash(Photo f,int token) throws Exception{
        MessageDigest md=MessageDigest.getInstance("SHA-256");
        long bytes=0;
        try(InputStream in=getContentResolver().openInputStream(f.uri)){
            byte[] buf=new byte[65536];
            int n;
            while((n=in.read(buf))!=-1){
                if(run.get()!=token)return null;
                md.update(buf,0,n);bytes+=n;
            }
        }
        return bytes==f.size?android.util.Base64.encodeToString(md.digest(),android.util.Base64.NO_WRAP):null;
    }
    private boolean soft(Photo f) throws IOException {
        Bitmap b=getContentResolver().loadThumbnail(f.uri,new Size(384,384),null);
        int w=b.getWidth(),h=b.getHeight();
        if(Math.min(w,h)<32){b.recycle();return false;}
        int[] pixels=new int[w*h];
        b.getPixels(pixels,0,w,0,0,w,h);
        b.recycle();
        return Focus.isSoft(pixels,w,h);
    }
    private void scan(boolean duplicates){
        if(!visible||locked)return;
        final int token=run.incrementAndGet();
        Map<String,Photo> snapshot=photos;
        analyzer.execute(()->{
            Map<Long,Integer> sizes=new HashMap<>();
            for(Photo f:snapshot.values())if(!f.video)sizes.merge(f.size,1,Integer::sum);
            List<Photo> work=new ArrayList<>();
            for(Photo f:snapshot.values())if(!f.video&&(duplicates?sizes.get(f.size)>1:!f.screen))work.add(f);
            Map<String,JSONArray> groups=new LinkedHashMap<>();
            JSONArray results=new JSONArray();
            int current=0,skipped=0;
            long last=0;
            for(Photo f:work){
                if(token!=run.get())return;
                try{
                    if(duplicates){
                        String h=hash(f,token);
                        if(h!=null)groups.computeIfAbsent(h,x->new JSONArray()).put(f.key);
                        else skipped++;
                    }else if(soft(f))results.put(f.key);
                }catch(Exception e){skipped++;}
                current++;
                long now=android.os.SystemClock.elapsedRealtime();
                if(now-last>=180 && token==run.get()){
                    send("progress("+current+","+work.size()+")");last=now;
                }
            }
            if(duplicates)for(JSONArray group:groups.values())if(group.length()>1)results.put(group);
            int missed=skipped;
            runOnUiThread(()->{if(token==run.get())send("scanned("+results+","+missed+")");});
        });
    }

    private void play(Photo photo){
        if(!visible||!photo.video)return;
        Dialog dialog=new Dialog(this,android.R.style.Theme_Material_NoActionBar_Fullscreen);
        movie=dialog;
        FrameLayout f=new FrameLayout(this);f.setBackgroundColor(Color.BLACK);
        VideoView v=new VideoView(this);
        f.addView(v,new FrameLayout.LayoutParams(-1,-2,Gravity.CENTER));
        Button done=new Button(this);done.setText("Close");done.setOnClickListener(x->dialog.dismiss());
        f.addView(done,new FrameLayout.LayoutParams(-2,-2,Gravity.TOP|Gravity.END));
        dialog.setContentView(f);dialog.setOnDismissListener(d->{v.stopPlayback();movie=null;});
        dialog.show();
        MediaController controller=new MediaController(this);
        controller.setAnchorView(v);v.setMediaController(controller);
        v.setOnErrorListener((player,a,b)->{
            Toast.makeText(this,"Preview unavailable on this device.",Toast.LENGTH_SHORT).show();dialog.dismiss();return true;
        });
        v.setVideoURI(photo.uri);v.start();
    }

    // A swipe only updates the local review list. Only Android can execute this request.
    private void requestTrash(String json){
        if(locked||!visible)return;
        try{
            JSONArray ids=new JSONArray(json);
            if(ids.length()<1||ids.length()>250)throw new IllegalArgumentException();
            ArrayList<Uri> uris=new ArrayList<>();List<String> keys=new ArrayList<>();
            for(int i=0;i<ids.length();i++){
                Photo f=photos.get(ids.getString(i));
                if(f==null)throw new IllegalArgumentException();
                uris.add(f.uri);keys.add(f.key);
            }
            PendingIntent request=MediaStore.createTrashRequest(getContentResolver(),uris,true);
            locked=true;pending=keys;
            startIntentSenderForResult(request.getIntentSender(),TRASH,null,0,0,0);
        }catch(Exception e){locked=false;pending=null;send("trashResult([],true)");}
    }
    @Override protected void onActivityResult(int code,int result,Intent data){
        super.onActivityResult(code,result,data);
        if(code==TRASH){
            locked=false;
            JSONArray moved=result==RESULT_OK&&pending!=null?new JSONArray(pending):new JSONArray();
            pending=null;cache.evictAll();
            send("trashResult("+moved+",false)");
        }
    }
    private final class Bridge {
        @JavascriptInterface public void start(){runOnUiThread(()->{ready=true;refresh();});}
        @JavascriptInterface public void access(){runOnUiThread(MainActivity.this::ask);}
        @JavascriptInterface public void reload(){runOnUiThread(MainActivity.this::refresh);}
        @JavascriptInterface public void permissions(){runOnUiThread(()->{
            if(visible)startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,Uri.parse("package:"+getPackageName())));
        });}
        @JavascriptInterface public void vibrate(){runOnUiThread(()->{if(web!=null)web.performHapticFeedback(HapticFeedbackConstants.CLOCK_TICK);});}
        @JavascriptInterface public void analyze(boolean duplicates){runOnUiThread(()->scan(duplicates));}
        @JavascriptInterface public void cancel(){run.incrementAndGet();}
        @JavascriptInterface public void movie(String key){runOnUiThread(()->{Photo f=photos.get(key);if(f!=null)play(f);});}
        @JavascriptInterface public void trash(String keys){runOnUiThread(()->requestTrash(keys));}
    }
}
