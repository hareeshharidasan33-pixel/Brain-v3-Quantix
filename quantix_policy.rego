package quantix

default allow = false

# allow admins everything
allow {
  input.user.role == "admin"
}

# block prompts containing disallowed keywords
deny_keyword {
  some k
  disallowed := ["copyright", "steal", "pirate", "illegal", "private data"]
  contains(lower(tostring(input.payload.prompt)), disallowed[k])
}

# size limit for very large prompts (word count)
deny_large_payload {
  input.payload != null
  size := count(split(tostring(input.payload.prompt), " "))
  size > 5000
}

# final allow rule: allow if not denied and not large
allow {
  not deny_keyword
  not deny_large_payload
}

# helper: case-insensitive substring check
contains(s, sub) {
  indexof(s, sub) >= 0
}
