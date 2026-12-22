# CloudWatch Slack Lambda

A Lambda function for notifying Slack channels when a CloudWatch Alarm is triggered.

## Example

Below is an example Slack message driven by data provided by:

* The CloudWatch Alarm event
* Tags set on the CloudWatch Alarm

![Diagram](./docs/example.png)

## Tags

The following tags are used to configure the Slack message.

| Name                       | Description                                                                |
|----------------------------|----------------------------------------------------------------------------|
| skpr.io/cluster            | The name of the cluster which this CloudWatch Alarm is associated with     |
| skpr.io/project            | The project which this CloudWatch Alarm is associated with                 |
| skpr.io/environment        | The environment which this CloudWatch Alarm is associated with             |
| skpr.io/instance           | A fallback tag to be used when project and environment are not appropriate |
| skpr.io/link/dashboard     | A link to a dashboard which can provide context to the CloudWatch Alarm    |
| skpr.io/link/documentation | A link to documentation which can provide context to the CloudWatch Alarm  |
| skpr.io/asset/icon         | A link to an icon which can provide context to the Slack message           |

## Testing Lambda

An example of the json payload sent to the Lambda function for testing is below:

```json
{
  "alarmArn": "arn:aws:cloudwatch:ap-southeast-2:[account]:alarm:[name]",
  "alarmData": {
    "state": {
      "reason": "My test reason"
    },
    "configuration": {
      "description": "A test description"
    }
  }
}
```

## Icons

The [assets](./assets) directory contains icons which can be used with the `skpr.io/asset/icon` tag.

Icons are generated from [assets/src/generate.js](./assets/src/generate.js). To add or change an icon, update the `ICONS` list and run:

```bash
cd assets/src
pnpm install
pnpm run generate
```
