import { Router } from 'express';
import express from 'express';
import { EndpointController } from '../controllers/EndpointController';
import { EventController } from '../controllers/EventController';

const router = Router();

router.use(express.json());

router.get('/endpoints', EndpointController.list);
router.get('/endpoints/:id', EndpointController.get);
router.post('/endpoints', EndpointController.create);
router.patch('/endpoints/:id', EndpointController.update);
router.delete('/endpoints/:id', EndpointController.remove);

router.get('/events', EventController.search);
router.get('/events/stream', EventController.stream);
router.post('/events/:id/replay', EventController.replay);
router.get('/events/:id', EventController.getById);

export default router;
