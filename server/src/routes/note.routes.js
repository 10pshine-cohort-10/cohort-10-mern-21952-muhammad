import { Router } from 'express';
import { noteController } from '../controllers/note.controller.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);
router.get('/', noteController.list);
router.get('/export', noteController.exportAll);
router.post('/import', noteController.importMany);
router.get('/:id', noteController.get);
router.post('/', noteController.create);
router.put('/:id', noteController.update);
router.delete('/:id', noteController.remove);

export default router;
