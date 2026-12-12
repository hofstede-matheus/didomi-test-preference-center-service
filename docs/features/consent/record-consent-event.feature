Feature: Record consent event

  A caller records one or more consent changes for an existing user.
  The known consent ids are "email_notifications" and "sms_notifications".
  Each change stores whether that consent is enabled.
  Recording a consent event does not require authentication.

  Rule: The user must exist

    Scenario: Reject a user id that is not a UUID
      When a consent event is recorded for user "invalid-id" enabling "email_notifications"
      Then the request is rejected with status 404
      And the message is "The user with id invalid-id was not found."
      And no consent change is stored

    Scenario: Reject an unknown user
      Given no user with id "00000000-0000-0000-0000-000000000000"
      When a consent event is recorded for user "00000000-0000-0000-0000-000000000000" enabling "email_notifications"
      Then the request is rejected with status 404
      And the message is "The user with id 00000000-0000-0000-0000-000000000000 was not found."
      And no consent change is stored

  Rule: The consent id must be known

    Scenario Outline: Accept a known consent
      Given a user with no consent preferences
      When a consent event sets "<consent_id>" to <enabled>
      Then the response status is 201
      And the user's current "<consent_id>" preference is <enabled>

      Examples:
        | consent_id          | enabled |
        | email_notifications | true    |
        | sms_notifications   | true    |
        | email_notifications | false   |

    Scenario: Reject an unknown consent id
      Given a user with no consent preferences
      When a consent event sets "invalid-consent" to true
      Then the request is rejected with status 422
      And the message is "The consent id invalid-consent is invalid."
      And the user still has no consent preferences

  Rule: Every consent id is validated before any change is stored

    Scenario: One unknown consent id rejects the whole request
      Given a user with no consent preferences
      When a consent event sets "email_notifications" to true and "invalid-consent" to true
      Then the request is rejected with status 422
      And the user still has no consent preferences

  Rule: An empty change list leaves preferences unchanged

    Scenario: Record no consent changes
      Given a user with no consent preferences
      When a consent event is recorded with no changes
      Then the response status is 201
      And the user still has no consent preferences
