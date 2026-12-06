# NodeBB Plugin - Topic Data

[![npm version](https://img.shields.io/npm/v/nodebb-plugin-topic-data)](https://www.npmjs.com/package/nodebb-plugin-topic-data)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

Advanced topic activity data for NodeBB.

Topic Data adds detailed activity information to NodeBB topics. It allows users and administrators to see who viewed a topic, who follows it, who contributed to it, and who upvoted the topic's first post.

## Features

### Topic Viewers

See who has viewed a topic.

- View a list of registered users who visited a topic.
- Display the viewer count on topic pages and topic lists.
- Show the recorded number of visits for each user.
- Display each user's most recent visit.
- Track guest visits separately from registered users.
- Avoid counting repeated guest visits within the deduplication period.
- Configure visibility by category and user group.
- Exclude selected user groups from tracking.
- Configure data retention and the maximum number of viewer records.

Guest visits are counted separately. Guest identities are not displayed as named users.

### Topic Followers

See who follows a topic.

- Display a list of users following a topic.
- Show user information and profile details.
- Configure visibility and access permissions.
- Allow eligible users to hide themselves from the list.
- Represent hidden followers with placeholders.
- Configure category and group restrictions.
- Disabled by default.

### Topic Authors

See who has contributed to a topic.

- Display a list of users who posted in the topic.
- Show the number of posts written by each author.
- Sort authors alphabetically.
- Configure visibility by category and user group.

### Post Upvotes

Access information about positive votes on the first post of a topic.

- Click the upvote count in supported topic lists to open NodeBB's native voting modal.
- View the users who upvoted the topic's first post.
- Use NodeBB's original voting interface. The plugin does not introduce a separate voting system.

## User Interface

Topic Data provides two display modes for its user lists.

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


## Screenshots

The following screenshots show parts of the Topic Data interface.

![Topic Data interface](screenshots/webshot-export-2026-12-06T03-58-06.png)

![Topic Data interface](screenshots/webshot-export-2026-12-06T03-59-11.png)

![Topic Data interface](screenshots/%D7%A6%D7%99%D7%9C%D7%95%D7%9D%20%D7%9E%D7%A1%D7%9A%202026-12-06%20054031.png)

![Topic Data interface](screenshots/%D7%A6%D7%99%D7%9C%D7%95%D7%9D%20%D7%9E%D7%A1%D7%9A%202026-12-06%20055216.png)

## Privacy and Permissions

The plugin includes privacy and access controls for viewer and follower information.

- Allow eligible users to hide themselves from viewer and follower lists.
- Respect NodeBB's invisible user status when displaying viewer information, according to the configured behavior.
- Configure visibility permissions by user group.
- Configure access according to category and group restrictions.
- Choose whether hidden viewers are omitted or represented by placeholders.
- Administrators can see hidden entries marked as hidden.

Guest tracking uses a hash derived from the visitor's IP address, User-Agent, and the forum secret. The original IP address is not stored by this tracking mechanism. Guest fingerprints are used for visit deduplication and are periodically cleaned up.

Basic bot filtering is performed using User-Agent information.

## Administration

The administration page provides configuration options for the plugin.

### General Settings

Configure the plugin's general behavior and permissions.

### Viewer Settings

Configure viewer tracking, guest counting, visibility, retention, excluded groups, and the maximum number of records.

### Follower Settings

Configure follower list visibility, privacy, category and group restrictions, and display behavior.

### Author Settings

Configure author list visibility, category and group restrictions, and display behavior.

### Cache

Optional in-memory caching is available and disabled by default.

The cache duration can be configured between 5 and 600 seconds.

## Historical Data Import

The plugin can import some historical reading information from NodeBB's existing read-tracking data.

Important limitations:

- The import is partial and depends on the historical data available in NodeBB.
- It imports the last recorded read time for registered users and existing topics.
- It does not reconstruct actual visit counts.
- It does not import guest viewing history.
- Existing newer tracking information is not overwritten.
- Excluded user groups are respected.
- The import runs in the background and provides progress information.

## Additional Tools

### CSV Export

Administrators can export viewer, follower, and author information for a topic to CSV.

The export includes hidden users, with a separate indication of their visibility status where applicable.

### Data Cleanup

Administrative tools are available for clearing stored tracking data by topic, user, or across all topics.

### User Deletion Cleanup

Tracking information associated with deleted users is cleaned up in the background.

## Technical Information

- Package name: nodebb-plugin-topic-data
- Current version: 0.2.0
- License: MIT
- Declared NodeBB compatibility: 3.6.0 and later
- Languages: English and Hebrew

The plugin uses NodeBB's database abstraction rather than relying directly on a specific database implementation.

## Installation

Run installation commands from your NodeBB installation directory.

### Install from npm

```bash
npm install nodebb-plugin-topic-data
```

After installation, activate Topic Data in the NodeBB administration panel, build NodeBB, and restart your NodeBB process.

### Install directly from GitHub

```bash
npm install github:hershaleh/nodebb-plugin-topic-data
```

After installation, activate Topic Data in the NodeBB administration panel, build NodeBB, and restart your NodeBB process.

### Install through the NodeBB administration panel

When the package is listed in the NodeBB Plugin Manager, it can be found under the administration panel's plugin management page. Install and activate it there, then build and restart NodeBB as required.

### Development Installation

For local development, use `npm link` to connect a local copy of the plugin to your NodeBB installation.

From the plugin directory:

```bash
npm link
```

From the NodeBB installation directory:

```bash
npm link nodebb-plugin-topic-data
./nodebb build
```

The plugin can then be activated through the NodeBB administration panel.

## Support

- Report bugs and request features: https://github.com/hershaleh/nodebb-plugin-topic-data/issues
- Source code: https://github.com/hershaleh/nodebb-plugin-topic-data

## License

This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for the complete license text.
