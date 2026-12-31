package com.gofit.nativekit

import android.annotation.SuppressLint
import android.content.Context
import com.google.android.gms.common.ConnectionResult
import com.google.android.gms.common.GoogleApiAvailability
import com.google.android.gms.fitness.FitnessLocal
import com.google.android.gms.fitness.LocalRecordingClient
import com.google.android.gms.fitness.data.LocalDataType
import com.google.android.gms.fitness.data.LocalField
import com.google.android.gms.fitness.request.LocalDataReadRequest
import com.google.android.gms.tasks.Tasks
import java.util.concurrent.TimeUnit

/** Google's on-device Recording API: counts steps in the background without an account or a running app. */
@SuppressLint("MissingPermission")
object Steps {
  private val TYPES = listOf(LocalDataType.TYPE_STEP_COUNT_DELTA, LocalDataType.TYPE_DISTANCE_DELTA)

  private fun hasVersion(context: Context, version: Int) =
    GoogleApiAvailability.getInstance().isGooglePlayServicesAvailable(context, version) == ConnectionResult.SUCCESS

  fun available(context: Context) = hasVersion(context, LocalRecordingClient.LOCAL_RECORDING_CLIENT_STEPS_MIN_VERSION_CODE)

  /** Distance needs a newer Play services than steps do. */
  private fun types(context: Context) =
    if (hasVersion(context, LocalRecordingClient.LOCAL_RECORDING_CLIENT_MIN_VERSION_CODE)) TYPES else TYPES.take(1)

  fun subscribe(context: Context) {
    val client = FitnessLocal.getLocalRecordingClient(context)
    Tasks.await(client.subscribe(LocalDataType.TYPE_STEP_COUNT_DELTA), 15, TimeUnit.SECONDS)
    runCatching { Tasks.await(client.subscribe(LocalDataType.TYPE_DISTANCE_DELTA), 15, TimeUnit.SECONDS) }
  }

  fun unsubscribe(context: Context) {
    val client = FitnessLocal.getLocalRecordingClient(context)
    TYPES.forEach { type -> runCatching { Tasks.await(client.unsubscribe(type), 15, TimeUnit.SECONDS) } }
  }

  fun read(context: Context, startMs: Long, endMs: Long): List<Map<String, Double>> {
    val request = LocalDataReadRequest.Builder()
      .apply { types(context).forEach { aggregate(it) } }
      .bucketByTime(1, TimeUnit.HOURS)
      .setTimeRange(startMs, endMs, TimeUnit.MILLISECONDS)
      .build()
    val response = Tasks.await(FitnessLocal.getLocalRecordingClient(context).readData(request), 20, TimeUnit.SECONDS)
    return response.buckets.mapNotNull { bucket ->
      var steps = 0
      var meters = 0f
      bucket.dataSets.forEach { set ->
        set.dataPoints.forEach { point ->
          point.dataType.fields.forEach { field ->
            when (field) {
              LocalField.FIELD_STEPS -> steps += point.getValue(field).asInt()
              LocalField.FIELD_DISTANCE -> meters += point.getValue(field).asFloat()
            }
          }
        }
      }
      if (steps == 0 && meters == 0f) null
      else mapOf("start" to bucket.getStartTime(TimeUnit.MILLISECONDS).toDouble(), "steps" to steps.toDouble(), "meters" to meters.toDouble())
    }
  }
}
