Feature: Get user

  A caller can retrieve one user by id, including that user's current consent preferences.
  Retrieving a user does not require authentication.

  Rule: Only an existing user can be retrieved

    Scenario: Retrieve an existing user
      Given a user with email "valid@email.com"
      When that user is retrieved by id
      Then the response status is 200
      And the response includes the id, the email, and the current consents

    Scenario: Retrieve an unknown user
      Given no user with id "00000000-0000-0000-0000-000000000000"
      When the user "00000000-0000-0000-0000-000000000000" is retrieved
      Then the request is rejected with status 404
      And the message is "The user with id 00000000-0000-0000-0000-000000000000 was not found."

    Scenario: Retrieve a user with an id that is not a UUID
      When the user "invalid-id" is retrieved
      Then the request is rejected with status 404
      And the message is "The user with id invalid-id was not found."
