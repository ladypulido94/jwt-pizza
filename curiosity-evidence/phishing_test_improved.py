from sklearn.feature_extraction.text import CountVectorizer
from sklearn.naive_bayes import MultinomialNB
from sklearn.pipeline import make_pipeline
from sklearn.metrics import classification_report, confusion_matrix

training_emails = [
    "Urgent verify your account password",
    "Click here to claim your free prize",
    "Your account has been suspended",
    "Confirm your banking information immediately",
    "You won a gift card click this link",
    "Update your password to avoid suspension",
    "Send your credit card information",
    "Claim your reward before it expires",
    "Our meeting is scheduled for tomorrow",
    "Please review the attached homework",
    "Your order has been delivered",
    "Happy birthday hope you have a great day",
    "The project deadline is next Friday",
    "Can we schedule a team meeting",
    "Here are the notes from class",
    "Thank you for attending the conference"
]
training_labels = ["phishing"] * 8 + ["legitimate"] * 8

# Add these examples after the original training_labels line.
training_emails.extend([
    "Please buy gift cards and send me the codes",
    "I need you to purchase gift cards",
    "Can you buy prepaid cards for me",
    "Purchase gift cards and keep this confidential",
    "Change your password through the official portal",
    "Scheduled password update for employees",
    "Visit the official website to reset your password",
    "IT department routine password maintenance"
])
training_labels.extend(["phishing"] * 4 + ["legitimate"] * 4)

model = make_pipeline(CountVectorizer(), MultinomialNB())
model.fit(training_emails, training_labels)

test_emails = [
    "Urgent confirm your account information",
    "Click here to claim your reward",
    "Your password expires immediately",
    "Please send your banking information",
    "Your meeting is scheduled for Friday",
    "Here are the project notes",
    "Thank you for your order",
    "Happy birthday have a wonderful day",
    "Urgent team meeting tomorrow",
    "Your professor needs your password",
    "Please update your password using the official website",
    "Can you purchase gift cards for me"
]
expected_labels = [
    "phishing", "phishing", "phishing", "phishing",
    "legitimate", "legitimate", "legitimate", "legitimate",
    "legitimate", "phishing", "legitimate", "phishing"
]
predictions = model.predict(test_emails)

for email, expected, predicted in zip(test_emails, expected_labels, predictions):
    status = "PASS" if expected == predicted else "FAIL"
    print(f"\nEmail: {email}")
    print(f"Expected: {expected}")
    print(f"Predicted: {predicted}")
    print(f"Result: {status}")

accuracy = sum(
    expected == predicted
    for expected, predicted in zip(expected_labels, predictions)
) / len(expected_labels)
print(f"\nAccuracy: {accuracy:.2%}")
print("\nClassification Report:")
print(classification_report(expected_labels, predictions, zero_division=0))
print("\nConfusion Matrix:")
print(confusion_matrix(expected_labels, predictions,
                       labels=["legitimate", "phishing"]))
