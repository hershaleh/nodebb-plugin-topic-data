# NodeBB Plugin – Topic Data

**Advanced topic activity data for NodeBB**

An advanced plugin for displaying activity data and user information for every topic in a NodeBB forum.

The plugin lets you see who viewed a topic, who follows it, who contributed to it, and enhances the way poll results are accessed and displayed.

---

# Features

## Who Viewed the Topic?

Track users who have viewed each topic and display their viewing activity.

- Display a list of users who viewed the topic.
- Open the list by clicking the view counter, both on the topic page and in topic lists.
- Display the number of visits recorded for each user.
- Display the user's most recent visit.
- Track guests separately from registered users.
- Prevent repeated visit counting within the time window configured in NodeBB.
- Restrict data collection and visibility by categories and user groups.
- Exclude specific user groups from view tracking.

### Who Follows the Topic?

Display users who follow each topic.

- Open the followers list by clicking the follower counter.
- Display user information.
- Support hiding users and displaying placeholders for hidden users.
- Dedicated privacy and access-control settings.
- Enable or disable this feature independently of the other data lists.

This feature is disabled by default and can be enabled through the Admin Control Panel.

### Who Posted in the Topic?

Display users who have contributed to a topic.

- List all users who posted in the topic.
- Display the number of posts written by each user.
- Sort the list by username.
- Restrict list visibility by categories and user groups.

### Improved Poll Vote Viewing

Easier access to poll voting information from topic lists.

- Clicking the vote counter in recent topic lists opens NodeBB's original voting modal for the first post in the topic.
- A list view is also available, as described below.

---

## 🖥️ User Interface

The data interface is designed to be convenient, responsive, and naturally integrated into the forum.

### Two Display Modes

Users can switch between two display modes:

- **Avatar View** — A circular layout displaying user avatars.
- **List View** — A detailed list of users.

The selected display preference is saved in the browser and applies to the other data panels as well.

### Search and Navigation

- Search for users by username.
- Gradually load lists in batches of up to 100 users.
- Load additional users when needed.
- Display NodeBB user cards when hovering over an avatar.

### Theme Compatibility

The plugin automatically detects topic counters and attaches the relevant actions to them.

If a theme uses a different HTML structure, the selectors used to identify the counters can be customized through the plugin settings using CSS selectors.

---

## Privacy & Permissions

The plugin includes privacy and access-control settings that allow administrators to control what information is displayed to users.

### Hide Yourself

Users can be given the option to hide themselves from the viewers or followers lists.

- The option can be enabled for all registered users or selected user groups.
- The privacy setting is available in the user's account settings.
- Depending on the list type and configuration, hidden users can either appear as placeholders or be omitted entirely.

### Invisible Users in NodeBB

The plugin also takes NodeBB's Invisible status into account.

Administrators can configure whether Invisible users appear in the viewers list. Administrators can see hidden users according to the plugin's settings.

### Visibility Permissions

Permissions can be configured separately for each data type:

- Which categories the list is available in.
- Which user groups can view the list.
- Which groups are excluded from view tracking.
- Which users can use the self-hiding option.

### Guest Privacy

To prevent duplicate guest visit counts, the plugin uses a hash generated from the IP address and User-Agent string.

- The actual IP address is not stored in the plugin's data.
- The hash is used to recognize returning guests within the relevant time window.
- The hash is retained only for the period required by the counting mechanism.
- Bots are filtered based on their User-Agent.

---

## Admin Control Panel

A central administration interface provides control over the plugin's features and allows administrators to customize them for their forum.

### General Settings

- Enable or disable opening the poll voting modal from topic lists.
- Enable optional in-memory caching for lists.
- Configure the cache duration.

### Viewers Panel Settings

- Enable or disable the viewers list.
- Select the categories and user groups in which the list is available.
- Exclude specific groups from view tracking.
- Enable or disable guest tracking.
- Configure the retention period for viewing data.
- Set the maximum number of viewers stored and displayed for each topic.
- Configure how hidden and Invisible users are displayed.

The default maximum is 5,000 viewers per topic, and it can be increased to 100,000.

### Followers Panel Settings

- Enable or disable the list.
- Select permitted categories and user groups.
- Configure which groups can use the self-hiding option.

### Authors Panel Settings

- Enable or disable the list.
- Restrict data visibility by categories and user groups.

### Cache Settings

- Caching is disabled by default.
- Configure the cache duration.
- Set a value between 5 and 600 seconds.

When caching is enabled, there may be a short delay before displayed lists reflect the latest data.

---

## Historical Data Import

The plugin includes a tool for importing existing read-tracking data from NodeBB.

This makes it possible to recover some historical viewing information for activity that took place before the plugin was installed.

The import runs in the background and includes:

- Scanning existing NodeBB read-tracking data.
- Adding historical viewing data to the plugin's database.
- Displaying import progress.
- Avoiding overwriting newer data.
- Respecting groups excluded from view tracking.

**Important:** The import is partial. NodeBB stores the most recent read time for each registered user and topic, rather than a complete history of every visit. Therefore, the import cannot reconstruct the actual number of visits and does not include guest data.

---

## Additional Tools

### CSV Export

Export a topic's data list to a CSV file through the Admin Control Panel.

The export also includes hidden users, with their status indicated in a dedicated column.

### Data Cleanup

- Delete viewing data for a specific topic.
- Remove a specific user's viewing data.
- Delete all viewing data collected by the plugin.

**Warning:** Deletion operations cannot be undone. Use them with care.

When a user is deleted from NodeBB, the plugin also removes the associated viewing and privacy data.

---

## Technical Details

- Built on NodeBB's database abstraction layer.
- Follows the NodeBB plugin architecture.
- Stores viewing data using dedicated data structures.
- Supports gradual loading of lists.
- Provides user search through the plugin's data layer.
- Optional in-memory caching to reduce repeated data access.
- Automatic cleanup of old viewing data according to the configured retention period.
- Supports separate language files.

### Supported Languages

- English
- Hebrew

---

## Notes

- New viewing data is collected from the moment the plugin is enabled.
- Long-term data retention may increase database storage usage.
- Enabling caching may cause a short delay before lists are updated.
- The plugin's viewing data is not identical to NodeBB's original read-tracking data.

---

## 📦 Installation

### Install Directly from GitHub

From your NodeBB installation directory, run:

```bash
npm install github:hershaleh/nodebb-plugin-topic-data
```

After installation:

1. Rebuild NodeBB.
2. Open the Admin Control Panel.
3. Find and activate **Topic Data** in the plugins section.
4. Configure the plugin settings.

### Install from npm

Once the package is published to npm, it can also be installed using:

```bash
npm install nodebb-plugin-topic-data
```

Then rebuild NodeBB and activate the plugin through the Admin Control Panel.

### Development Installation

For local development, the plugin can also be linked using `npm link`.

---

## 📄 License

MIT License
