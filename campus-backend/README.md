# Campus backend schema (Strapi, MySQL)

Copy `src/api/*` into your Strapi project's `src/api`, then restart Strapi.

## Naming rules
- Every attribute is prefixed with its content type in camelCase: `queueState`, `lectureDate`, `staffMemberEmail`. Nothing is a bare `status`, `name`, `type`, `title`, `settings`, etc.
- Strapi reserved words (id, documentId, createdAt, updatedAt, publishedAt, locale, status, ...) are never used as attribute names; the build script checks this.
- Settings are stored in `admn-setting` (collection `admn_settings`), never `settings`.
- Draft and publish is off for every type.

## Settings cascade
`admn-setting` rows have a scope (platform, country, university, branch). Resolve a key by looking at branch, then university, then country, then platform. Seed `queueNoShowMinutes = 0.5` at platform scope.

## Notes
- `face-template.faceTemplateVector` and `student.studentDeviceId` are private (not returned by the API); lock `face-template` down to the device-socket/service layer.
- `course.courseLecturesByLecturer` is JSON like `{ "<staffMemberId>": [lectureNumbers] }`; update it in a lifecycle hook when `courseLecturer` changes. `lectureLecturer` also keeps each lecture's own lecturer.
- `lectureNumber` should be unique per course: enforce in a lifecycle hook (Strapi has no composite unique).
- Geofences are JSON polygons: `{ "type": "Polygon", "coordinates": [[[lng, lat], ...]] }`.
- Absence colours: `attendanceRecordOutcome = absent` with a reason is warning, without a reason is red.
