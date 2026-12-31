package com.gofit.nativekit

import androidx.core.content.FileProvider

/** A subclass so the authority can't clash with other libraries' FileProviders. */
class UpdateFileProvider : FileProvider()
