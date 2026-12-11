# AI-Powered Phishing Email Detection: Testing Accuracy and Reliability

## 1. Topic and motivation

I wanted to explore how artificial intelligence can be used in cybersecurity, especially to detect phishing emails. I was curious about how an email security system can distinguish a normal message from a malicious one and whether it can make mistakes when the two messages use similar language.

This topic relates to QA and DevOps because machine learning systems need to be tested for reliability before deployment. Unlike traditional software, a machine learning model learns patterns from training data instead of relying exclusively on explicitly programmed rules. I wanted to investigate how to evaluate those predictions and identify cases where the model fails.

## 2. Research

The main concepts behind this experiment are explained in the scikit-learn documentation:

- **CountVectorizer:** Converts text into numerical features by counting occurrences of words. This allows a machine learning algorithm to process email text.
- **Multinomial Naive Bayes:** A machine learning algorithm that uses probabilities to classify text based on the words in the training examples.
- **Model evaluation:** Accuracy, precision, recall, F1-score, and confusion matrices help measure the performance of a classifier. Accuracy alone does not explain which types of mistakes the model makes.

In phishing detection, a false positive occurs when a legitimate email is flagged as phishing. A false negative occurs when a phishing email is classified as legitimate. Both are important: false positives can interrupt normal communication, while false negatives can expose users to security risks.

## 3. Current state of the technology

Modern email security systems use more than simple text classification. For example, Microsoft Defender for Office 365 provides anti-phishing capabilities involving impersonation protection, mailbox intelligence, and spoof detection. Email authentication, sender reputation, and behavioral signals can provide additional context beyond the words in a message.

More advanced natural language processing models, including transformer-based models, can represent relationships between words and their context. However, even advanced models require evaluation against changing attack patterns and legitimate messages that resemble malicious ones.

For this experiment, I chose Naive Bayes as a simple baseline that could be trained and tested locally. The goal was to understand the QA process, not to reproduce a production email security system.

## 4. Experiments

### Research question

How accurately can a simple machine learning model distinguish phishing emails from legitimate emails, and what kinds of messages cause classification errors?

### Methodology

I trained a Multinomial Naive Bayes model using 16 synthetic email messages: eight phishing examples and eight legitimate examples. I then evaluated it using 12 separate synthetic messages, six from each category. The test labels were assigned in advance according to the intended scenario. Some test cases deliberately included overlapping vocabulary or less obvious phishing language.

### Reproduction instructions

The experiment uses Python 3 and scikit-learn. On macOS or Linux, run:

```bash
mkdir phishing-experiment
cd phishing-experiment
python3 -m venv venv
source venv/bin/activate
pip install scikit-learn
```

Create a file named `phishing_test.py` with the following code:

```python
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
```

Execute the experiment:

```bash
python3 phishing_test.py
```

### Experiment 1: Results

| Email                                                  | Expected   | Predicted  | Result |
| ------------------------------------------------------ | ---------- | ---------- | ------ |
| Urgent confirm your account information                | Phishing   | Phishing   | PASS   |
| Click here to claim your reward                        | Phishing   | Phishing   | PASS   |
| Your password expires immediately                      | Phishing   | Phishing   | PASS   |
| Please send your banking information                   | Phishing   | Phishing   | PASS   |
| Your meeting is scheduled for Friday                   | Legitimate | Legitimate | PASS   |
| Here are the project notes                             | Legitimate | Legitimate | PASS   |
| Thank you for your order                               | Legitimate | Legitimate | PASS   |
| Happy birthday have a wonderful day                    | Legitimate | Legitimate | PASS   |
| Urgent team meeting tomorrow                           | Legitimate | Legitimate | PASS   |
| Your professor needs your password                     | Phishing   | Phishing   | PASS   |
| Please update your password using the official website | Legitimate | Phishing   | FAIL   |
| Can you purchase gift cards for me                     | Phishing   | Legitimate | FAIL   |

The model correctly classified 10 of the 12 test messages, resulting in an accuracy of **83.33%**.

| Class      | Precision | Recall | F1-score | Support |
| ---------- | --------: | -----: | -------: | ------: |
| Legitimate |      0.83 |   0.83 |     0.83 |       6 |
| Phishing   |      0.83 |   0.83 |     0.83 |       6 |

The confusion matrix was:

| Actual / Predicted | Legitimate | Phishing |
| ------------------ | ---------: | -------: |
| Legitimate         |          5 |        1 |
| Phishing           |          1 |        5 |

### Analysis of failures

The first failure was a false positive: the model classified a legitimate password update message as phishing. One possible explanation is that words such as "update" and "password" appeared in phishing training examples. The model uses word counts and does not understand the full context of a message.

The second failure was a false negative: the model classified a gift card request as legitimate. This example represents a simulated social engineering scenario. Its wording differs from the gift card example in the training data, which may explain the error. I did not inspect the model's individual feature weights, so these explanations are hypotheses rather than confirmed causes.

### Evidence from experiment 1

These are screenshots from my terminal when I ran the first experiment.

![Running the first experiment](curiosity-evidence/experiment-1-1.png)

![Two failed test cases](curiosity-evidence/experiment-1-2.png)

![First classification report and confusion matrix](curiosity-evidence/experiment-1-3.png)

### Experiment 2: Improving the training data

After seeing the two failures, the next question was whether adding more examples could help the model classify those emails correctly. The hypothesis was that adding examples of legitimate password updates and phishing gift card requests would improve the results.

I added eight training emails (four from each category). I kept the algorithm and all 12 test emails the same so I could compare the results.

To reproduce this experiment, add the following code immediately after the original `training_labels` line, before training the model:

```python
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
```

Run `python3 phishing_test.py` again. Both versions of the script are also available in the [evidence folder](curiosity-evidence/).

### Experiment 2: Results

Both emails that failed in the first experiment passed in the second one. The other ten emails still passed.

| Metric             | Experiment 1 | Experiment 2 |
| ------------------ | -----------: | -----------: |
| Training emails    |           16 |           24 |
| Test emails        |           12 |           12 |
| Passed             |           10 |           12 |
| Failed             |            2 |            0 |
| Accuracy           |       83.33% |         100% |
| False positives    |            1 |            0 |
| False negatives    |            1 |            0 |
| Phishing precision |         0.83 |         1.00 |
| Phishing recall    |         0.83 |         1.00 |
| Phishing F1-score  |         0.83 |         1.00 |

The second confusion matrix was:

```text
[[6 0]
 [0 6]]
```

The accuracy increased by 16.67 percentage points on the same test cases. This is useful for regression testing because I can check that fixing two failures did not break the other ten cases.

### Evidence from experiment 2

![Running the second experiment](curiosity-evidence/experiment-2-1.png)

![Both previous failures now pass](curiosity-evidence/experiment-2-2.png)

![Second classification report and confusion matrix](curiosity-evidence/experiment-2-3.png)

### Limitations

The second experiment used the same test emails, and the new training examples were chosen after seeing the failures. This means the 100% accuracy does not prove the model will work better on new emails. A separate set of unseen emails would be needed to test that.

The dataset was small, synthetic, and balanced. Real email traffic contains much more varied language and a different proportion of phishing messages. The labels represent intended scenarios rather than independently verified real emails. In practice, a password update or gift card request cannot always be classified from its text alone. The measured accuracy therefore describes only these 12 test cases and should not be interpreted as real-world detection accuracy. The installed scikit-learn version was not recorded in the supplied experiment output.

## 5. What I learned and connection to QA and DevOps

The first experiment showed me that accuracy does not tell the whole story. Even with 83.33% accuracy, the model missed a phishing email and marked a legitimate email as phishing. Looking at the confusion matrix helped me understand the difference between these errors.

The second experiment showed how much the training data can affect the results. I did not change the algorithm, but adding eight examples helped fix the two failed cases. However, getting 100% on the same test cases does not mean the model is perfect.

This relates to QA because we need to test different situations, including cases where legitimate and phishing emails use similar words. We can keep the original tests and run them again after making changes to check for regressions.

It also relates to DevOps because these tests could be part of a CI/CD pipeline. Every time the training data or model changes, the pipeline could run the tests and check metrics such as accuracy and recall. In a real system, I would also monitor the model after deployment because phishing techniques can change over time. I did not implement a CI/CD pipeline for this experiment.

If I continued this project, I would use a larger dataset and new test emails that the model has never seen. I would also like to see how adding information about the sender, instead of only using the email text, affects the results.

## References and resources

- Scikit-learn, [Naive Bayes](https://scikit-learn.org/stable/modules/naive_bayes.html).
- Scikit-learn, [Feature extraction](https://scikit-learn.org/stable/modules/feature_extraction.html).
- Scikit-learn, [Metrics and scoring: quantifying the quality of predictions](https://scikit-learn.org/stable/modules/model_evaluation.html).
- Microsoft Learn, [Anti-phishing protection in Microsoft 365](https://learn.microsoft.com/en-us/defender-office-365/anti-phishing-protection-about).
- Vaswani et al., [Attention Is All You Need](https://arxiv.org/abs/1706.03762), 2017.
