Feature: Delete user

  Deleting a user removes that user.
  Deletion reports success when the id is unknown or is not a UUID.
  Deleting a user does not require authentication.

  Rule: An existing user is removed

    Scenario: Delete an existing user
      Given a user with email "valid@email.com"
      When that user is deleted
      Then the response status is 200
      And retrieving that user is rejected with status 404

  Rule: Deletion succeeds when no user is addressed

    Scenario Outline: Delete a user that cannot be found
      When a user is deleted with id "<id>"
      Then the response status is 200

      Examples:
        | id                                   |
        | invalid-id                           |
        | 00000000-0000-0000-0000-000000000000 |
