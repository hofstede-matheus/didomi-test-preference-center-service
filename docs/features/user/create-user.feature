Feature: Create user

  A caller can register a user with an email address.
  The new user receives an id and starts with no consent preferences.
  Creating a user does not require authentication.

  Rule: The email must be syntactically valid

    An email has a local part, an @ sign, and a domain that contains a dot.
    It contains no whitespace.

    Scenario Outline: Accept or reject an email
      When a user is created with email "<email>"
      Then the result is "<result>"

      Examples:
        | email           | result                                      |
        | valid@email.com | created with status 201                     |
        | invalid-email   | rejected with status 422 as an invalid email |

  Rule: An email can belong to only one user

    Uniqueness compares the email exactly, including letter case.

    Scenario: Reject a duplicate email
      Given a user with email "valid@email.com"
      When a user is created with email "valid@email.com"
      Then the request is rejected with status 422
      And the message is "The email valid@email.com already exists."
      And no additional user is created

  Rule: A new user starts with no consent preferences

    Scenario: Create a user with a valid email
      When a user is created with email "valid@email.com"
      Then the response status is 201
      And the response includes a generated id
      And the email is "valid@email.com"
      And the consent list is empty
