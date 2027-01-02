package app.lecalc.calculator;

import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.List;

/** Reports whether the Android share sheet has at least one receiver for a MIME type. */
@CapacitorPlugin(name = "ShareTargets")
public class ShareTargetsPlugin extends Plugin {

    @PluginMethod
    public void hasShareTarget(PluginCall call) {
        String mimeType = call.getString("mimeType", "text/plain");
        if (mimeType == null || mimeType.trim().isEmpty()) {
            mimeType = "text/plain";
        }
        Intent intent = new Intent(Intent.ACTION_SEND);
        intent.setType(mimeType);
        List<ResolveInfo> targets = getContext()
            .getPackageManager()
            .queryIntentActivities(intent, PackageManager.MATCH_DEFAULT_ONLY);
        JSObject result = new JSObject();
        result.put("value", targets != null && !targets.isEmpty());
        call.resolve(result);
    }
}
