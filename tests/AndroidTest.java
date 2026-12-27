package app.flick.gallery;
import static org.junit.Assert.*;
import android.app.*;
import android.os.*;
import android.webkit.*;
import android.content.pm.*;
import android.widget.*;
import android.content.*;
import android.net.*;
import java.lang.reflect.*;
import java.io.*;
import java.util.*;
import org.junit.*;
import org.junit.runner.RunWith;
import org.robolectric.*;
import org.robolectric.android.controller.*;
import org.robolectric.annotation.*;
import org.robolectric.shadows.*;

@RunWith(RobolectricTestRunner.class)
@Config(sdk=33,manifest=Config.NONE)
public class AndroidTest {
 @Test public void activityAndPermission() throws Exception{
    PackageInfo pi=new PackageInfo();
    pi.packageName="com.android.webview";
    ShadowWebView.setCurrentWebViewPackage(pi);
    ActivityController<MainActivity> ac=Robolectric.buildActivity(MainActivity.class).setup();
    MainActivity a=ac.get();
    Method access=MainActivity.class.getDeclaredMethod("access");access.setAccessible(true);
    assertEquals(0,access.invoke(a));
    Shadows.shadowOf(a.getApplication()).grantPermissions("android.permission.READ_MEDIA_IMAGES");
    assertEquals(1,access.invoke(a));
    Shadows.shadowOf(a.getApplication()).grantPermissions("android.permission.READ_MEDIA_VIDEO");
    assertEquals(2,access.invoke(a));
    Field field=a.getClass().getDeclaredField("web");field.setAccessible(true);
    WebView w=(WebView)field.get(a);
    System.out.println("WebView instantiated in Android test = "+(w!=null));
    assertNotNull(w);
    {
      assertNotNull(Shadows.shadowOf(w).getJavascriptInterface("Phone"));
      Object bridge=Shadows.shadowOf(w).getJavascriptInterface("Phone");
      Method launch=bridge.getClass().getDeclaredMethod("start");launch.setAccessible(true);launch.invoke(bridge);
      Shadows.shadowOf(Looper.getMainLooper()).idle();
      assertEquals("https://appassets.androidplatform.net/index.html",w.getUrl());
      assertTrue(w.getSettings().getJavaScriptEnabled());
      assertFalse(w.getSettings().getAllowFileAccess());
    }
    Method serve=MainActivity.class.getDeclaredMethod("serve",Uri.class);serve.setAccessible(true);
    WebResourceResponse invalid=(WebResourceResponse)serve.invoke(a,Uri.parse("https://example.org/"));
    assertEquals(404,invalid.getStatusCode());
    Method trash=MainActivity.class.getDeclaredMethod("requestTrash",String.class);trash.setAccessible(true);
    trash.invoke(a,"[\"bogus-key\"]");
    Shadows.shadowOf(Looper.getMainLooper()).idle();
    assertTrue(Shadows.shadowOf(w).getLastEvaluatedJavascript().contains("trashResult([],true)"));
    a.onActivityResult(11,Activity.RESULT_CANCELED,null);
    assertTrue(Shadows.shadowOf(w).getLastEvaluatedJavascript().contains("trashResult([],false)"));
    ac.pause().stop().destroy();
 }
 @Test public void exactFilesAndTrashRequest()throws Exception{
  PackageInfo pi=new PackageInfo();pi.packageName="com.android.webview";ShadowWebView.setCurrentWebViewPackage(pi);
  ActivityController<MainActivity> ac=Robolectric.buildActivity(MainActivity.class).setup();
  MainActivity a=ac.get();
  Field website=MainActivity.class.getDeclaredField("web");website.setAccessible(true);
  WebView w=(WebView)website.get(a);
  Object bridge=Shadows.shadowOf(w).getJavascriptInterface("Phone");
  Method launch=bridge.getClass().getDeclaredMethod("start");launch.setAccessible(true);launch.invoke(bridge);
  Shadows.shadowOf(Looper.getMainLooper()).idle();
  android.database.MatrixCursor rows=new android.database.MatrixCursor(new String[]{"_id","_size","datetaken","date_added","_display_name","relative_path","date_modified","width"});
  for(int i=0;i<3;i++)rows.addRow(new Object[]{i+1,5,1700000000000L,1700000000,"Screenshot_"+i+".png","Pictures/",1700000000,900});
  Class<?> cls=Class.forName("app.flick.gallery.MainActivity$Photo");
  Constructor<?> ctor=cls.getDeclaredConstructor(android.database.Cursor.class,boolean.class,Uri.class);ctor.setAccessible(true);
  Uri collection=android.provider.MediaStore.Images.Media.getContentUri("external_primary");
  Map<String,Object> entries=new LinkedHashMap<>();
  Field key=cls.getDeclaredField("key");key.setAccessible(true);
  Method hash=MainActivity.class.getDeclaredMethod("hash",cls,int.class);hash.setAccessible(true);
  Field run=MainActivity.class.getDeclaredField("run");run.setAccessible(true);
  int token=((java.util.concurrent.atomic.AtomicInteger)run.get(a)).get();
  List<String> hashes=new ArrayList<>();
  while(rows.moveToNext()){
   Object photo=ctor.newInstance(rows,false,collection);
   entries.put((String)key.get(photo),photo);
   Field ss=cls.getDeclaredField("screen");ss.setAccessible(true);assertTrue(ss.getBoolean(photo));
   Uri uri=ContentUris.withAppendedId(collection,rows.getInt(0));
   byte[] bytes=(rows.getPosition()==2?"other":"alike").getBytes();
   Shadows.shadowOf(a.getContentResolver()).registerInputStreamSupplier(uri,()->new ByteArrayInputStream(bytes));
   hashes.add((String)hash.invoke(a,photo,token));
  }
  assertNotNull(hashes.get(0));assertEquals(hashes.get(0),hashes.get(1));assertNotEquals(hashes.get(0),hashes.get(2));
  Field list=MainActivity.class.getDeclaredField("photos");list.setAccessible(true);list.set(a,entries);
  class Provider extends ContentProvider{
   public boolean onCreate(){return true;}
   public android.database.Cursor query(Uri u,String[] p,String s,String[] ar,String o){return null;}
   public String getType(Uri u){return null;}
   public Uri insert(Uri u,ContentValues v){throw new AssertionError();}
   public int update(Uri u,ContentValues v,String s,String[] ar){throw new AssertionError();}
   public int delete(Uri u,String s,String[] ar){throw new AssertionError();}
   public Bundle call(String method,String arg,Bundle extras){
    assertEquals("create_trash_request",method);
    ClipData clip=extras.getParcelable("clip_data");assertEquals(1,clip.getItemCount());
    assertEquals(ContentUris.withAppendedId(collection,1),clip.getItemAt(0).getUri());
    ContentValues values=extras.getParcelable("content_values");assertEquals(Integer.valueOf(1),values.getAsInteger("is_trashed"));
    Bundle b=new Bundle();
    b.putParcelable("result",PendingIntent.getActivity(a,1,new Intent(a,MainActivity.class),PendingIntent.FLAG_IMMUTABLE));
    return b;
   }
  }
  Provider provider=new Provider();ProviderInfo info=new ProviderInfo();info.authority="media";provider.attachInfo(a,info);
  ShadowContentResolver.registerProviderInternal("media",provider);
  Method trash=MainActivity.class.getDeclaredMethod("requestTrash",String.class);trash.setAccessible(true);
  String one=entries.keySet().iterator().next();
  String request=new org.json.JSONArray().put(one).toString();
  trash.invoke(a,request);
  assertNotNull(Shadows.shadowOf(a).getLastIntentSenderRequest());
  a.onActivityResult(11,Activity.RESULT_CANCELED,null);
  assertTrue(Shadows.shadowOf(w).getLastEvaluatedJavascript().contains("trashResult([],false)"));
  trash.invoke(a,request);
  a.onActivityResult(11,Activity.RESULT_OK,null);
  assertTrue(Shadows.shadowOf(w).getLastEvaluatedJavascript().contains("trashResult("+request+",false)"));
  ac.pause().stop().destroy();
 }
}
