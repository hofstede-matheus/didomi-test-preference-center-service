Feature: Read current consent preferences

  Consent changes are recorded as events for a user.
  Reading the user returns the latest enabled value for each consent id.
  When both are present, "email_notifications" is listed before "sms_notifications".

  Rule: The current preference is the latest recorded value

    Scenario: The first consent appears on the user
      Given a user with no consent preferences
      When a consent event sets "email_notifications" to true
      And that user is retrieved
      Then the response status is 200
      And the user has one consent
      And the consent "email_notifications" is enabled

    Scenario: A later event replaces one consent and adds another
      Given a user whose "email_notifications" preference is enabled
      When a consent event sets "email_notifications" to false and "sms_notifications" to true
      And that user is retrieved
      Then the user has two consents
      And the first consent is "email_notifications" and it is disabled
      And the second consent is "sms_notifications" and it is enabled

    Scenario: Recording the same value again leaves the current preferences unchanged
      Given a user whose "email_notifications" preference is enabled
      When a consent event sets "email_notifications" to true
      And that user is retrieved
      Then the user has one consent
      And the consent "email_notifications" is enabled
