# A three-minute project demonstration

## Opening · 20 seconds

“Someone claiming to be a family member contacts you from a new number and asks for money. Can we show what deserves a second look, even when we cannot tell who wrote the message?”

## Live demonstration · 100 seconds

1. Choose **Check a message → New number · AED 2,500**. Explain why the unfamiliar number and request to transfer money deserve attention. The score is 81. Select **Bank safety reminder** and compare the result of 0.
2. Choose **Check a profile**. Run it empty, then try the officer example. Explain why the app needs evidence and why a name or account age alone cannot authenticate a person.
3. Choose **Check an image**. Compare the original and spliced images. Point to the heatmap. Recompression can reveal differences. Texture or cropping can also cause differences.
4. Choose **Audio & video**. Try the voice note, then the video. Both have a supplied transcript. Change the words to “We will meet at six” and run the clip check again. The audio stays the same while the text score changes. This demonstrates exactly what the system measures.

## Experiment · 40 seconds

Choose **Test the rules**. Run the 18 examples, then try the 12 harder cases. The curated set matches all 18 expected outcomes. The harder set matches 9 of 12. Two indirect requests are missed and one safety reminder triggers a false alarm. Read one of those messages aloud and ask the audience what extra context they would need.

| Actual label in harder set | Alert | No alert |
|---|---:|---:|
| Simulated scam | 4 | 2 |
| Ordinary message | 1 | 5 |

Precision is 4/5 and recall is 4/6 on these 12 fictional messages only. A score of 0 means no rules fired. It gives no guarantee of safety.

## Closing · 20 seconds

“The strongest result is an explanation people can check. Our next experiment would compare the rules on unseen examples from different languages and test whether a specialist media model improves detection.”

## Likely viva questions

- **Is this machine learning?** The implementation uses hand-written rules, Unicode processing, image statistics and limited file inspection. It does not train or call a model.
- **How is the score calculated?** Each signal has a weight. Multiply the unused fractions, subtract from one and scale to 100. With weights of 0.75 and 0.25 the calculation is 100 × (1 − 0.25 × 0.75) = 81.25, rounded to 81. The weights are heuristic.
- **Why do the voice and video examples score 75 instead of 81?** The example text spells out the amount. The numeric AED rule only recognises digits. This illustrates sensitivity to wording.
- **What can a student add in one day?** Write five new fictional scam messages and five ordinary examples. Predict the results before testing. Record false alarms and missed scams. Change one rule, then test on ten fresh examples. Explain the trade-off in class.

## Suggested one-day plan

| Time | Activity |
|---|---|
| 30 minutes | Publish and check the Pages URL |
| 60 minutes | Trace a message through engine.js and app.js |
| 90 minutes | Prepare original cases and record baseline outcomes |
| 90 minutes | Improve one rule and compare on fresh examples |
| 60 minutes | Test media on the presentation device and rehearse |
