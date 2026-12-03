/* eslint-disable import/no-unresolved */
import { Meteor } from 'meteor/meteor';
import { check, Match } from 'meteor/check';
import { publishComposite } from 'meteor/reywood:publish-composite';
import { User } from 'meteor/socialize:user-model';

import { LikesCollection } from '../common/common.js';


const optionsArgumentCheck = {
    limit: Match.Optional(Number),
    skip: Match.Optional(Number),
    sort: Match.Optional(Object),
};


publishComposite('socialize.likesFor', async function publishLikesFor(linkedObjectId, options = { limit: 10, sort: { createdAt: -1 } }) {
    check(linkedObjectId, String);
    check(options, optionsArgumentCheck);
    if (this.userId) {
        const currentUser = User.createEmpty(this.userId);
        const blockedUserIds = await currentUser.blockedUserIdsAsync();
        const blockedByUserIds = await currentUser.blockedByUserIdsAsync();
        const blockIds = [...blockedUserIds, ...blockedByUserIds];

        if (!blockIds.includes(linkedObjectId)) {
            return {
                find() {
                    return LikesCollection.find({ linkedObjectId, userId: { $nin: blockIds } }, options);
                },
                children: [
                    {
                        find(like) {
                            return Meteor.users.find({ _id: like.userId }, { projection: User.fieldsToPublish });
                        },
                    },
                ],
            };
        }
    }
    return this.ready();
});
