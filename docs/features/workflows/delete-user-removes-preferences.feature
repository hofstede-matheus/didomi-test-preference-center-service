Feature: Deleting a user removes stored preferences

  Consent history is deleted with the user.
  After deletion, that user and those preferences are no longer available.

  Rule: A deleted user cannot be read or updated

    Scenario: Preferences are unavailable after the user is deleted
      Given a user whose "email_notifications" preference is enabled
      When that user is deleted
      Then retrieving that user is rejected with status 404
      And recording a consent event for that user is rejected with status 404
