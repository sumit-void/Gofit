package com.gofit.nativekit

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class UpdaterTest {
  @Test fun acceptsReleasesOnGitHub() {
    assertTrue(Updater.isTrusted("https://github.com/sumit-void/Gofit/releases/download/v1.6.0/GoFit-1.6.0.apk"))
  }

  @Test fun refusesEverythingElse() {
    for (url in listOf(
      "http://github.com/a.apk", "https://github.com.evil.com/a.apk", "https://evil.com/github.com/a.apk", "https://github.com@evil.com/a.apk",
      "https://user@github.com/a.apk", "https://github.com:8443/a.apk", "file:///sdcard/a.apk", "not a url", "",
    )) assertFalse(url, Updater.isTrusted(url))
  }
}
