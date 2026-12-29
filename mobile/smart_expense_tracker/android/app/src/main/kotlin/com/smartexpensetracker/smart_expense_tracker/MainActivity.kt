package com.smartexpensetracker.smart_expense_tracker

import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel
import androidx.core.content.FileProvider
import android.content.Intent
import java.io.File
import java.util.UUID

class MainActivity : FlutterActivity() {
    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)
        MethodChannel(flutterEngine.dartExecutor.binaryMessenger, "expense_tracker/report_share")
            .setMethodCallHandler { call, result ->
                if (call.method != "shareCsv") {
                    result.notImplemented()
                    return@setMethodCallHandler
                }
                val bytes = call.arguments as? ByteArray
                if (bytes == null) {
                    result.error("invalid_data", "CSV data is required.", null)
                    return@setMethodCallHandler
                }
                try {
                    val directory = File(cacheDir, "reports/${UUID.randomUUID()}")
                    directory.mkdirs()
                    val file = File(directory, "expense-report.csv")
                    file.writeBytes(bytes)
                    val uri = FileProvider.getUriForFile(this, "$packageName.reportfiles", file)
                    val intent = Intent(Intent.ACTION_SEND).apply {
                        type = "text/csv"
                        putExtra(Intent.EXTRA_STREAM, uri)
                        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                    }
                    startActivity(Intent.createChooser(intent, "Share expense report"))
                    result.success(null)
                } catch (error: Exception) {
                    result.error("share_failed", "Could not share report.", null)
                }
            }
    }
}
