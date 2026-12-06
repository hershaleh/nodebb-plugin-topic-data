# NodeBB Plugin - Topic Data

Advanced topic activity data for NodeBB.

Topic Data is a plugin that adds detailed activity information to NodeBB topics. It allows users and administrators to see who viewed a topic, who follows it, who contributed to it, and provides improved access to post upvote information.

## Features

### Topic Viewers

See who has viewed a topic.

- View a list of users who visited a topic.
- Display the viewer count on topic pages and topic lists.
- Show the number of visits made by each user.
- Display each user's most recent visit.
- Track guests separately from registered users.
- Prevent repeated visits from being counted within NodeBB's configured view tracking interval.
- Configure visibility by category and user group.
- Exclude selected user groups from tracking.
- Configure data retention and maximum viewer records.

### Topic Followers

See who follows a topic.

- Display a list of users following a topic.
- Show user information and profile details.
- Configure visibility and privacy options.
- Allow users to hide themselves from the list.
- Support hidden entries and placeholders.
- Configure access permissions.
- Disabled by default.

### Topic Authors

See who has contributed to a topic.

- Display a list of users who posted in the topic.
- Show the number of posts written by each user.
- Sort authors alphabetically.
- Configure visibility by category and user group.

### Post Upvotes

Improved access to information about positive votes on posts.

- Click the upvote count in topic lists to open NodeBB's native voting modal.
- View the users who upvoted the topic's first post.
- Use NodeBB's original voting interface rather than a separate voting system.

## User Interface

Topic Data provides two display modes:

### Avatar View

Display users as avatars in a compact layout.

### List View

Display users in a detailed list.

Additional interface features include:

- Switch between avatar and list views.
- Save the selected display preference in the browser.
- Search for users by name.
- Load results in batches of up to 100 users.
- Display user cards on hover.
- Support configurable CSS selectors for topic counters.

## Privacy and Permissions

The plugin includes several privacy and access controls.

- Allow users to hide themselves from viewer and follower lists.
- Support NodeBB's invisible user behavior for viewer information.
- Configure visibility permissions by user group.
- Configure access according to category and group restrictions.
- Choose whether hidden users are omitted or represented by placeholders.
- Allow administrators to view hidden entries according to the configured permissions.

Guest tracking uses a hash derived from the visitor's IP address and User-Agent. The original IP address is not stored by this tracking mechanism.

Bot filtering is performed using User-Agent information.

## Administration

The administration panel provides configuration options for the plugin.

### General Settings

Configure the plugin's general behavior and permissions.

### Viewer Settings

Configure viewer tracking, visibility, retention, excluded groups, and maximum records.

### Follower Settings

Configure follower list visibility, privacy, and display behavior.

### Author Settings

Configure author list visibility and display behavior.

### Cache

Optional caching is available and disabled by default.

The cache duration can be configured between 5 and 600 seconds.

## Historical Data Import

The plugin can import some historical reading information from NodeBB's existing read tracking data.

Important limitations:

- The import is partial and depends on the historical data available in NodeBB.
- It imports the last known read time for registered users and topics.
- It does not reconstruct actual visit counts.
- It does not import guest viewing history.
- Existing newer tracking information is not overwritten.
- Excluded user groups are respected.
- The import runs in the background and provides progress information.

## Additional Tools

### CSV Export

Export viewer information to a CSV file.

The export includes hidden users, with a separate indication of their visibility status.

### Data Cleanup

Administrative tools are available for cleaning up stored tracking data.

### User Deletion Cleanup

Tracking information associated with deleted users is cleaned up asynchronously.

## Technical Information

- Plugin name: nodebb-plugin-topic-data
- Current version: 0.2.0
- License: MIT
- NodeBB compatibility: 3.6.0 and later
- Languages: English and Hebrew

The plugin uses NodeBB's database abstraction rather than relying directly on a specific database implementation.

## Installation

### Install directly from GitHub

From your NodeBB installation directory, run:

```bash
npm install github:hershaleh/nodebb-plugin-topic-data
```

After installation, activate the plugin through the NodeBB administration panel and configure its settings.

### Install from npm

Once the package is published on npm, it can be installed using:

```bash
npm install nodebb-plugin-topic-data
```

### Development Installation

For local development, you can use npm link to connect a local copy of the plugin to your NodeBB installation.

## License

This project is licensed under the MIT License.

See the LICENSE file for the full license text.
